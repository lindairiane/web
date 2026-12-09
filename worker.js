/* Lo único que corre en servidor de toda la web:
   - /api/contacto: el formulario de contacto, por correo a Linda;
   - /api/entrar, /api/sesion, /api/salir y /api/publicar: lo de /escribir/.
     Linda entra con una contraseña (el secret PASSWORD) y el Worker hace el
     commit en GitHub con el secret GITHUB_TOKEN, que ella nunca ve.
   El resto (dist/) lo sirve Cloudflare como ficheros estáticos, sin pasar
   por aquí. Sin dependencias. */

import { EmailMessage } from 'cloudflare:email';

const LIMITE_CAMPO = 2000;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const post = request.method === 'POST';

    if (url.pathname === '/api/contacto') {
      if (!post) return texto('Método no permitido', 405);
      return recibirContacto(request, env);
    }
    if (url.pathname === '/api/entrar' && post) return entrar(request, env);
    if (url.pathname === '/api/sesion') return texto('', (await dentro(request, env)) ? 200 : 401);
    if (url.pathname === '/api/salir' && post) return new Response(null, { status: 204, headers: { 'set-cookie': cookie('', 0) } });
    if (['/api/publicar', '/api/entrada', '/api/borrar'].includes(url.pathname)) {
      // Leer una entrada es GET; lo que escribe, POST y desde la propia web.
      if ((post && !deAqui(request)) || !(await dentro(request, env))) return texto('Tienes que volver a entrar con la contraseña.', 401);
      if (!env.GITHUB_TOKEN) return texto('Falta la clave de GitHub en Cloudflare (el secret GITHUB_TOKEN): avisa a Manu.', 500);
      if (url.pathname === '/api/entrada') return leerEntrada(url, env);
      if (!post) return texto('Método no permitido', 405);
      return url.pathname === '/api/publicar' ? publicar(request, env) : borrar(request, env);
    }

    return env.ASSETS.fetch(request);
  },
};

/* ---------------------------------------------------------------
   La sesión de /escribir/ (como /admin/ de lasadcum): una cookie con la
   hora, firmada con la contraseña. Cambiar la contraseña cierra todas.
   --------------------------------------------------------------- */
const SESION = 'linda';
const DIAS = 180;

async function firmar(env, msg) {
  const clave = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.PASSWORD),
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', clave, new TextEncoder().encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Sin salir antes al primer carácter distinto: el tiempo no dice cuánto se ha acertado.
function iguales(a, b) {
  let r = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) r |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return r === 0;
}

async function dentro(req, env) {
  if (!env.PASSWORD) return false;
  const c = new RegExp(`(?:^|;\\s*)${SESION}=(\\d+)\\.([0-9a-f]+)`).exec(req.headers.get('cookie') || '');
  return !!c && Date.now() - Number(c[1]) < DIAS * 864e5 && iguales(c[2], await firmar(env, c[1]));
}

const cookie = (valor, edad) => `${SESION}=${valor}; Path=/; Max-Age=${edad}; HttpOnly; Secure; SameSite=Strict`;

// Lo que escribe tiene que venir de la propia web (un formulario de otra no puede).
const deAqui = (req) => req.headers.get('origin') === new URL(req.url).origin;

async function entrar(req, env) {
  if (!deAqui(req)) return texto('No.', 403);
  if (!env.PASSWORD) return texto('Falta la contraseña en Cloudflare (el secret PASSWORD): avisa a Manu.', 500);
  // Sin los espacios de los lados: uno de más al pegarla no deja fuera.
  const pw = String((await req.json().catch(() => ({}))).password || '').trim();
  let libre = true; // diez intentos por minuto y por IP (wrangler.jsonc → ratelimits)
  try {
    libre = (await env.LOGIN_LIMIT?.limit({ key: req.headers.get('cf-connecting-ip') || 'local' }))?.success ?? true;
  } catch (e) {
    console.error('sin límite de intentos:', e);
  }
  if (libre && iguales(pw, env.PASSWORD.trim())) {
    const ahora = String(Date.now());
    return new Response(null, { status: 204, headers: { 'set-cookie': cookie(`${ahora}.${await firmar(env, ahora)}`, DIAS * 86400) } });
  }
  console.log('entrada fallida', { libre }); // en Workers → Logs, sin nada de la contraseña
  await new Promise((r) => setTimeout(r, 1000));
  return texto(libre ? 'Esa no es la contraseña.' : 'Demasiados intentos: espera un minuto.', 401);
}

/* ---------------------------------------------------------------
   /escribir/: leer, publicar (nueva o encima de una que ya está) y borrar
   entradas de posts/<categoría>/ del repo de Linda, cada cosa en un único
   commit. Workers Builds reconstruye la web sola.
   --------------------------------------------------------------- */
const NOMBRE = /^\d{4}-\d{2}-\d{2}_[a-z0-9-]+(?:\.html|-\d+\.webp)$/;
const ENTRADA = /^\d{4}-\d{2}-\d{2}_[a-z0-9-]+\.html$/;
const CATEGORIA = /^[a-z0-9-]+$/;

function github(env) {
  const gh = (ruta, opciones = {}) =>
    fetch(`https://api.github.com/repos/${env.REPO}${ruta}`, {
      ...opciones,
      headers: {
        accept: 'application/vnd.github+json',
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        'user-agent': 'lindaporn-escribir',
        ...opciones.headers,
      },
    });
  const pedir = async (ruta, opciones) => {
    const res = await gh(ruta, opciones);
    if (!res.ok) {
      console.error('GitHub', ruta, res.status, await res.text());
      throw new Error(res.status === 401 ? 'la clave de GitHub ha caducado: avisa a Manu' : `GitHub ha dicho ${res.status}`);
    }
    return res.json();
  };
  // Un commit con varios cambios: { path, base64 } escribe y { path, borrar: true } quita.
  const commit = async (cambios, mensaje) => {
    const ref = await pedir(`/git/ref/heads/${env.RAMA}`);
    const padre = await pedir(`/git/commits/${ref.object.sha}`);
    const arbol = [];
    for (const c of cambios) {
      const sha = c.borrar
        ? null
        : (await pedir('/git/blobs', { method: 'POST', body: JSON.stringify({ content: c.base64, encoding: 'base64' }) })).sha;
      arbol.push({ path: c.path, mode: '100644', type: 'blob', sha });
    }
    const nuevo = await pedir('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: padre.tree.sha, tree: arbol }) });
    const hecho = await pedir('/git/commits', { method: 'POST', body: JSON.stringify({ message: mensaje, tree: nuevo.sha, parents: [ref.object.sha] }) });
    await pedir(`/git/refs/heads/${env.RAMA}`, { method: 'PATCH', body: JSON.stringify({ sha: hecho.sha }) });
  };
  // El texto de un fichero tal como está en GitHub, o null si no existe.
  const leer = async (path) => {
    const res = await gh(`/contents/${path}?ref=${env.RAMA}`, { headers: { accept: 'application/vnd.github.raw' } });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`GitHub ha dicho ${res.status}`);
    return res.text();
  };
  return { commit, leer };
}

const tituloDe = (html, otro) => html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.trim() || otro;

async function leerEntrada(url, env) {
  const categoria = url.searchParams.get('categoria') || '';
  const archivo = url.searchParams.get('archivo') || '';
  if (!CATEGORIA.test(categoria) || !ENTRADA.test(archivo)) return texto('Esa entrada no existe.', 400);
  try {
    const html = await github(env).leer(`posts/${categoria}/${archivo}`);
    if (html === null) return texto('Esa entrada ya no está (¿la has borrado?).', 404);
    return new Response(JSON.stringify({ html }), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  } catch (err) {
    return texto(`No he podido abrirla: ${err.message}.`, 502);
  }
}

async function publicar(req, env) {
  const { categoria, ficheros, reemplazar } = await req.json().catch(() => ({}));
  if (!CATEGORIA.test(categoria || '')) return texto('Falta la categoría.', 400);
  if (!Array.isArray(ficheros) || !ficheros.length || ficheros.some((f) => !NOMBRE.test(f?.nombre || '') || typeof f.base64 !== 'string')) {
    return texto('La entrada no ha llegado bien. Prueba otra vez.', 400);
  }
  const entrada = ficheros.filter((f) => f.nombre.endsWith('.html'));
  if (entrada.length !== 1) return texto('La entrada no ha llegado bien. Prueba otra vez.', 400);

  const carpeta = `posts/${categoria}`;
  try {
    const { commit, leer } = github(env);
    const existe = (await leer(`${carpeta}/${entrada[0].nombre}`)) !== null;
    if (existe && !reemplazar) return texto('existe', 409);
    const html = new TextDecoder().decode(Uint8Array.from(atob(entrada[0].base64), (c) => c.charCodeAt(0)));
    const titulo = tituloDe(html, entrada[0].nombre);
    await commit(
      ficheros.map((f) => ({ path: `${carpeta}/${f.nombre}`, base64: f.base64 })),
      `${/^<!--\s*borrador\s*-->/m.test(html) ? 'Borrador' : existe ? 'Corrige' : 'Nueva entrada'}: ${titulo}`,
    );
  } catch (err) {
    return texto(`No se ha podido publicar: ${err.message}.`, 502);
  }
  return texto('Publicado. En unos minutos estará en la web.', 200);
}

// Borra la entrada y sus fotos de al lado (las que nombra: <fecha>_<slug>-N.webp).
// Las de las entradas del WordPress, en assets/img/, se quedan: alguna sale también en las galerías.
// Nada se pierde del todo: está en el historial de GitHub.
async function borrar(req, env) {
  const { categoria, archivo } = await req.json().catch(() => ({}));
  if (!CATEGORIA.test(categoria || '') || !ENTRADA.test(archivo || '')) return texto('Esa entrada no existe.', 400);
  const carpeta = `posts/${categoria}`;
  try {
    const { commit, leer } = github(env);
    const html = await leer(`${carpeta}/${archivo}`);
    if (html === null) return texto('Esa entrada ya no está.', 404);
    const base = archivo.replace(/\.html$/, '');
    const fotos = [...new Set([...html.matchAll(/\bsrc="([^"/:]+\.webp)"/gi)].map((m) => m[1]))]
      .filter((f) => f.startsWith(`${base}-`) && NOMBRE.test(f));
    await commit(
      [archivo, ...fotos].map((f) => ({ path: `${carpeta}/${f}`, borrar: true })),
      `Borra: ${tituloDe(html, archivo)}`,
    );
  } catch (err) {
    return texto(`No se ha podido borrar: ${err.message}.`, 502);
  }
  return texto('Borrada. En unos minutos deja de verse en la web.', 200);
}

const texto = (mensaje, estado) =>
  new Response(JSON.stringify({ mensaje }), {
    status: estado,
    headers: { 'content-type': 'application/json; charset=utf-8' },
  });

async function recibirContacto(request, env) {
  let datos;
  try {
    datos = Object.fromEntries(await request.formData());
  } catch {
    return texto('No he entendido el formulario.', 400);
  }

  // Trampa antispam: los bots rellenan todos los campos, incluido el oculto.
  if (datos.web) return texto('Gracias.', 200);

  const nombre = recortar(datos.nombre);
  const email = recortar(datos.email);
  const mensaje = recortar(datos.mensaje);

  if (!nombre || !email || !mensaje) return texto('Faltan campos por rellenar.', 400);
  if (!/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(email)) return texto('Ese email no parece válido.', 400);

  try {
    await env.EMAIL.send(
      new EmailMessage(env.REMITENTE, env.DESTINO, correo({ nombre, email, mensaje, env })),
    );
  } catch (err) {
    console.error('Fallo al enviar', err);
    return texto('No he podido enviar el mensaje. Prueba a llamar o escribir por email.', 502);
  }

  return texto('Mensaje enviado. Te contesto en cuanto pueda.', 200);
}

const recortar = (valor) => String(valor ?? '').trim().slice(0, LIMITE_CAMPO);

/* ---------------------------------------------------------------
   Un correo RFC 5322 mínimo, a mano.
   Cuerpo y asunto en base64 para no pelearse con acentos ni con la
   longitud de línea, y así no hace falta ninguna librería de MIME.
   --------------------------------------------------------------- */
function correo({ nombre, email, mensaje, env }) {
  const cuerpo = [
    mensaje,
    '',
    '—',
    `De: ${nombre}`,
    `Email: ${email}`,
    `Enviado desde el formulario de ${dominio(env)}`,
  ].join('\r\n');

  // El nombre entero va en el cuerpo; en las cabeceras solo una versión corta
  // y sin caracteres peligrosos, para no pasarnos de los 78 caracteres por línea.
  const corto = paraCabecera(nombre);

  return [
    `From: Web Linda Iriane <${env.REMITENTE}>`,
    `To: <${env.DESTINO}>`,
    // Así, al darle a responder, la respuesta va a quien escribió.
    `Reply-To: "${corto}" <${email}>`,
    `Subject: ${asunto(`Contacto web — ${corto}`)}`,
    `Message-ID: <${crypto.randomUUID()}@${dominio(env)}>`,
    `Date: ${fechaRfc()}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    b64texto(cuerpo).replace(/(.{76})/g, '$1\r\n'),
  ].join('\r\n');
}

const b64 = (bytes) => {
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario);
};

const b64texto = (s) => b64(new TextEncoder().encode(s));

// RFC 2047: cada «encoded-word» debe caber en 75 caracteres y poder
// descodificarse por su cuenta. Se trocea por bytes —de 42 en 42, que son 56
// en base64— sin partir ningún carácter multibyte, y así ninguna línea pasa
// de los 78 caracteres que pide el RFC 5322.
function asunto(texto) {
  const bytes = new TextEncoder().encode(texto);
  const trozos = [];

  for (let i = 0; i < bytes.length; ) {
    let fin = Math.min(i + 42, bytes.length);
    while (fin > i && fin < bytes.length && (bytes[fin] & 0xc0) === 0x80) fin--;
    trozos.push(`=?utf-8?B?${b64(bytes.subarray(i, fin))}?=`);
    i = fin;
  }

  // Varios encoded-words se pliegan con un salto de línea y un espacio.
  return trozos.join('\r\n ');
}

// Ni saltos de línea ni comillas: por ahí es por donde un bot intentaría
// colar cabeceras extra (un Bcc, por ejemplo).
const paraCabecera = (valor) =>
  valor.replace(/[\r\n"<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) || 'sin nombre';

// El dominio sale del remitente: así solo se toca wrangler.jsonc si cambia.
const dominio = (env) => env.REMITENTE.split('@')[1];

// toUTCString() acaba en "GMT"; el RFC 5322 pide el desfase numérico.
const fechaRfc = () => new Date().toUTCString().replace('GMT', '+0000');
