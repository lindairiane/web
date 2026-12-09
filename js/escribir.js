/* Editor para escribir entradas del blog desde el navegador.
   Las fotos se convierten a WebP aquí mismo, con el conversor de imgToWeb.
   Dos maneras de publicar:
   - con contraseña: el Worker (worker.js) hace un único commit en GitHub con
     la entrada y sus fotos;
   - sin contraseña, como en El mundo de las Jordis: «Guardar» descarga la entrada
     y sus fotos, ya con su nombre, y se suben juntas a posts/<categoría>/
     desde la página de GitHub que se abre con el enlace.
   Las fotos van al lado de la entrada: 2026-12-09_titulo-1.webp.
   Con contraseña, además, «Guardar borrador» (se guarda en su repo con la
   marca <!-- borrador --> y la web no lo enseña) y «Tus entradas»: abrir una
   ya publicada, o un borrador, para corregirla (se guarda encima, con la
   misma dirección) o borrarla. */

const { repo, rama, web } = window.CONFIG;

// Lo de imgToWeb (receta 7). La miniatura la hace el build (sharp).
const IMGTOWEB = 'https://meowrhino.github.io/imgToWeb/js/converter.js';
const FOTO = { quality: 0.85, maxDimension: 2000, jpegFallback: false };

const $ = (id) => document.getElementById(id);

/* --------------------------------------------------------------- */

const acentos = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', ñ: 'n', ç: 'c' };

function slugificar(texto) {
  return texto
    .toLowerCase()
    .replace(/[áéíóúüñç]/g, (c) => acentos[c])
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

const hoy = () => new Date().toISOString().slice(0, 10);

/* ---------------------------------------------------------------
   Puerta de entrada: la contraseña la comprueba el Worker (worker.js), que
   deja una cookie para 180 días. Sin Worker (nuestra copia en github.io)
   solo vale «Escribir sin contraseña».
   --------------------------------------------------------------- */
try {
  localStorage.removeItem('li-clave'); // el token de GitHub de antes: fuera de este navegador
} catch {
  /* sin almacenamiento */
}

const mensajeDe = (res) => res.json().then((d) => d.mensaje).catch(() => `Error ${res.status}`);

$('entrar').addEventListener('click', async () => {
  const error = $('errorPuerta');
  error.hidden = true;
  try {
    const res = await fetch('/api/entrar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: $('password').value }),
    });
    if (!res.ok) throw new Error(res.status === 404 ? 'aquí no se puede entrar con contraseña; usa «Escribir sin contraseña»' : await mensajeDe(res));
    $('password').value = '';
    abrirEditor(true);
  } catch (err) {
    error.textContent = `No he podido entrar: ${err.message}`;
    error.hidden = false;
  }
});

$('password').addEventListener('keydown', (e) => e.key === 'Enter' && $('entrar').click());

$('salir').addEventListener('click', async () => {
  await fetch('/api/salir', { method: 'POST' }).catch(() => {});
  location.reload();
});

// conClave: publica directamente. Sin ella: solo «Guardar» y subirlo a mano.
function abrirEditor(conClave) {
  $('puerta').hidden = true;
  $('editor').hidden = false;
  $('salir').hidden = !conClave;
  $('publicar').hidden = !conClave;
  $('guardarBorrador').hidden = !conClave;
  // Sin contraseña, «Guardar» es el botón principal.
  $('descargar').className = conClave ? 'escritorio__secundario' : 'boton';
  $('fecha').value = hoy();
  refrescarRuta();
  recuperarBorrador();
  if (conClave) cargarLista();
}

$('sinClave').addEventListener('click', () => abrirEditor(false));

// Si ya entró en este navegador, directo al editor.
fetch('/api/sesion').then((res) => res.ok && abrirEditor(true)).catch(() => {});

/* ---------------------------------------------------------------
   Barra de formato
   --------------------------------------------------------------- */
const cuerpo = $('cuerpo');

function envolver(etiqueta) {
  const sel = window.getSelection();
  if (!sel.rangeCount || sel.isCollapsed) return alert('Selecciona antes el texto.');
  const rango = sel.getRangeAt(0);
  if (!cuerpo.contains(rango.commonAncestorContainer)) return;

  const nodo = document.createElement(etiqueta);
  try {
    rango.surroundContents(nodo);
  } catch {
    nodo.appendChild(rango.extractContents());
    rango.insertNode(nodo);
  }
}

// Pegar desde Word, WhatsApp o una web mete tipografías, colores y tablas.
// Se pega solo el texto; el formato se pone con los botones.
cuerpo.addEventListener('paste', (e) => {
  e.preventDefault();
  const plano = (e.clipboardData || window.clipboardData).getData('text/plain');
  const lineas = plano.split(/\n{2,}/).filter((t) => t.trim());

  if (lineas.length > 1) {
    // Varios párrafos: se insertan como tales.
    const trozo = document.createDocumentFragment();
    for (const linea of lineas) {
      const p = document.createElement('p');
      p.textContent = linea.trim();
      trozo.appendChild(p);
    }
    insertar(trozo);
  } else {
    insertar(document.createTextNode(plano));
  }
});

function insertar(nodo) {
  const sel = window.getSelection();
  if (!sel.rangeCount) return cuerpo.appendChild(nodo);
  const rango = sel.getRangeAt(0);
  rango.deleteContents();
  rango.insertNode(nodo);
  sel.collapseToEnd();
}

document.querySelectorAll('.escritorio__barra button').forEach((btn) => {
  btn.addEventListener('mousedown', (e) => e.preventDefault());
  btn.addEventListener('click', () => {
    const etiqueta = btn.dataset.etiqueta;
    if (etiqueta) return envolver(etiqueta);

    if (btn.dataset.accion === 'enlace') {
      const href = prompt('Pega la dirección (https://…)');
      if (!href) return;
      const sel = window.getSelection();
      if (!sel.rangeCount || sel.isCollapsed) return alert('Selecciona antes el texto.');
      const a = document.createElement('a');
      a.href = href;
      a.rel = 'noopener';
      const rango = sel.getRangeAt(0);
      try {
        rango.surroundContents(a);
      } catch {
        a.appendChild(rango.extractContents());
        rango.insertNode(a);
      }
      return;
    }

    if (btn.dataset.accion === 'foto') $('ficheroFoto').click();
  });
});

/* ---------------------------------------------------------------
   Fotos: se convierten a WebP aquí, en el navegador
   --------------------------------------------------------------- */
const pendientes = new Map(); // url temporal → foto en WebP (Blob)

$('ficheroFoto').addEventListener('change', async (e) => {
  const ficheros = [...e.target.files];
  e.target.value = '';

  for (const fichero of ficheros) {
    estado(`Preparando ${fichero.name}…`);
    try {
      // También lee HEIC (las del iPhone) y saca WebP en Safari.
      const { convertToWebp } = await import(IMGTOWEB);
      const { blob } = await convertToWebp(fichero, FOTO);

      const provisional = URL.createObjectURL(blob);
      pendientes.set(provisional, blob);

      const img = document.createElement('img');
      img.src = provisional;
      img.alt = '';
      cuerpo.appendChild(img);
      cuerpo.appendChild(document.createElement('p'));
      estado('');
    } catch (err) {
      console.warn(err);
      estado(`No he podido usar «${fichero.name}». Prueba a guardarla como JPG, o recarga la página.`, true);
    }
  }
  guardarBorrador();
});

/* ---------------------------------------------------------------
   Borrador: lo que se escribe no se pierde aunque se cierre la pestaña
   Las fotos no caben en localStorage, así que se guarda solo el texto y se
   avisa antes de salir si quedaba alguna sin publicar.
   --------------------------------------------------------------- */
const BORRADOR = 'li-borrador';

function guardarBorrador() {
  if (editando) return; // lo que se corrige ya está publicado: no hace falta borrador
  try {
    localStorage.setItem(
      BORRADOR,
      JSON.stringify({
        titulo: $('titulo').value,
        fecha: $('fecha').value,
        categoria: $('categoria').value,
        cuerpo: cuerpo.innerHTML,
      }),
    );
  } catch {
    /* sin espacio o sin permiso: se sigue escribiendo igual */
  }
}

function recuperarBorrador() {
  let guardado;
  try {
    guardado = JSON.parse(localStorage.getItem(BORRADOR) || 'null');
  } catch {
    return;
  }
  if (!guardado?.titulo && !guardado?.cuerpo?.trim()) return;

  $('titulo').value = guardado.titulo || '';
  if (guardado.fecha) $('fecha').value = guardado.fecha;
  if (guardado.categoria) $('categoria').value = guardado.categoria;
  // Las fotos del borrador apuntaban a blobs que ya no existen: fuera.
  cuerpo.innerHTML = (guardado.cuerpo || '').replace(/<img[^>]*src="blob:[^"]*"[^>]*>/g, '');
  refrescarRuta();
  estado('He recuperado lo que estabas escribiendo. Las fotos hay que volver a ponerlas.');
}

const olvidarBorrador = () => {
  try {
    localStorage.removeItem(BORRADOR);
  } catch {
    /* nada que borrar */
  }
};

let guardadoPendiente;
const guardarLuego = () => {
  clearTimeout(guardadoPendiente);
  guardadoPendiente = setTimeout(guardarBorrador, 800);
};

cuerpo.addEventListener('input', guardarLuego);
$('titulo').addEventListener('input', guardarLuego);
$('fecha').addEventListener('change', guardarBorrador);
$('categoria').addEventListener('change', guardarBorrador);

// Las fotos sí se perderían: si hay alguna sin publicar, avisamos al salir.
window.addEventListener('beforeunload', (e) => {
  if (!pendientes.size) return;
  e.preventDefault();
  e.returnValue = '';
});

/* ---------------------------------------------------------------
   Publicar: un único commit con la entrada y sus fotos
   --------------------------------------------------------------- */
const bytesABase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binario = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binario += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binario);
};

function estado(mensaje, error = false) {
  const el = $('estado');
  el.textContent = mensaje;
  el.classList.toggle('escritorio__estado--error', error);
}

// Nombre de cada foto, en el orden en que salen: 2026-12-09_titulo-1.webp…
// Al corregir, las nuevas siguen detrás de las que ya tenía (-3 si había -1 y -2).
function nombresDeFotos(base) {
  const nombres = new Map(); // url temporal → nombre
  const ya = [...cuerpo.querySelectorAll('img[data-src]')]
    .map((img) => Number(img.dataset.src.match(/-(\d+)\.webp$/)?.[1] || 0));
  const desde = Math.max(0, ...ya);
  for (const img of cuerpo.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    if (pendientes.has(src) && !nombres.has(src)) nombres.set(src, `${base}-${desde + nombres.size + 1}.webp`);
  }
  return nombres;
}

// Pasa el contenteditable a HTML limpio: fuera divs sueltos y estilos del navegador.
function cuerpoLimpio(nombres) {
  const copia = cuerpo.cloneNode(true);

  copia.querySelectorAll('*').forEach((el) => {
    // Los div sin nada los crea el navegador al dar a Intro; los de las entradas viejas se quedan.
    const suelto = el.tagName === 'DIV' && !el.attributes.length;
    el.removeAttribute('style');
    el.removeAttribute('class');
    if (suelto) {
      const p = document.createElement('p');
      p.innerHTML = el.innerHTML;
      el.replaceWith(p);
    }
    if (el.tagName === 'B') el.replaceWith(Object.assign(document.createElement('strong'), { innerHTML: el.innerHTML }));
    if (el.tagName === 'I') el.replaceWith(Object.assign(document.createElement('em'), { innerHTML: el.innerHTML }));
  });

  // Las fotos nuevas apuntan todavía al blob temporal: a su nombre, al lado de la entrada.
  // Las que ya tenía, a su src de siempre (el que se ve en el editor es otro).
  copia.querySelectorAll('img').forEach((img) => {
    const nombre = nombres.get(img.getAttribute('src'));
    if (nombre) img.setAttribute('src', nombre);
    if (img.dataset.src) {
      img.setAttribute('src', img.dataset.src);
      img.removeAttribute('data-src');
    }
  });

  // Texto suelto sin envolver → párrafo.
  const trozos = [...copia.childNodes].map((nodo) =>
    nodo.nodeType === 3 ? (nodo.textContent.trim() ? `<p>${nodo.textContent.trim()}</p>` : '') : nodo.outerHTML || '',
  );

  return trozos
    .join('\n')
    .replace(/<p>\s*(?:<br\s*\/?>)?\s*<\/p>/g, '')
    .trim();
}

function refrescarRuta() {
  // Al corregir, la dirección no cambia aunque cambie el título.
  const slug = editando ? editando.base.slice(11) : slugificar($('titulo').value) || 'sin-titulo';
  const fecha = $('fecha').value || hoy();
  $('ruta').textContent = `${web}/${fecha.slice(0, 4)}/${fecha.slice(5, 7)}/${fecha.slice(8, 10)}/${slug}/`;
}

$('titulo').addEventListener('input', refrescarRuta);
$('fecha').addEventListener('change', refrescarRuta);

// La entrada y sus fotos, ya con el nombre que tienen que tener.
// borrador: con la marca arriba, para que el build no la publique.
function ficherosDeLaEntrada(borrador = false) {
  const titulo = $('titulo').value.trim();
  const base = editando?.base || `${$('fecha').value || hoy()}_${slugificar(titulo)}`;
  const nombres = nombresDeFotos(base);
  const cabecera = `${borrador ? '<!-- borrador -->\n' : ''}${editando?.cabecera || ''}`;
  const ficheros = [
    { nombre: `${base}.html`, blob: new Blob([`${cabecera}<h1>${titulo}</h1>\n\n${cuerpoLimpio(nombres)}\n`], { type: 'text/html' }) },
    ...[...nombres].map(([src, nombre]) => ({ nombre, blob: pendientes.get(src) })),
  ];
  return { ficheros, nombres, base };
}

/* Sin contraseña, como en El mundo de las Jordis: se descargan la entrada y
   sus fotos, y se suben juntas a su carpeta desde GitHub (el enlace la abre).
   Con contraseña, es la salida de emergencia si no se puede publicar. */
$('descargar').addEventListener('click', async () => {
  if (!$('titulo').value.trim()) return estado('Ponle un título.', true);
  if (!cuerpo.textContent.trim() && !cuerpo.querySelector('img')) return estado('La entrada está vacía.', true);

  const { ficheros } = ficherosDeLaEntrada();
  for (const f of ficheros) {
    const enlace = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f.blob), download: f.nombre });
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 10000);
    await new Promise((ok) => setTimeout(ok, 400)); // si van de golpe, el navegador se salta alguno
  }

  const carpeta = $('categoria').value;
  const subir = $('subir');
  subir.href = `https://github.com/${repo}/upload/${rama}/posts/${carpeta}`;
  subir.hidden = false;
  estado(`Guardados ${ficheros.length === 1 ? 'el archivo' : `los ${ficheros.length} archivos`} en Descargas. Ahora: «Subirlos a la web» y arrástralos todos juntos.`);
});

async function enviar(categoria, ficheros, reemplazar) {
  const res = await fetch('/api/publicar', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ categoria, ficheros, reemplazar }),
  });
  if (res.status === 409) {
    if (!confirm('Ya hay una entrada con ese título y esa fecha. ¿La reemplazo?')) return false;
    return enviar(categoria, ficheros, true);
  }
  if (!res.ok) throw new Error(await mensajeDe(res));
  return true;
}

// Publicar (sale en la web) o guardar como borrador (se guarda, no sale).
async function guardar(borrador) {
  if (!$('titulo').value.trim()) return estado('Ponle un título.', true);
  if (!borrador && !cuerpo.textContent.trim() && !cuerpo.querySelector('img')) return estado('La entrada está vacía.', true);
  if (borrador && editando && !editando.borrador
    && !confirm('Esta entrada está publicada. Si la guardas como borrador, deja de verse en la web hasta que la publiques. ¿Sigo?')) return;

  const botones = [$('publicar'), $('guardarBorrador')];
  botones.forEach((b) => (b.disabled = true));
  try {
    const { ficheros: blobs, nombres, base } = ficherosDeLaEntrada(borrador);
    const ficheros = [];
    for (const f of blobs) ficheros.push({ nombre: f.nombre, base64: bytesABase64(await f.blob.arrayBuffer()) });
    estado('Subiendo…');
    // Al corregir ya se sabe que existe: se guarda encima sin preguntar.
    if (!(await enviar($('categoria').value, ficheros, Boolean(editando)))) return estado('');

    if (!editando) olvidarBorrador();
    if (!borrador) {
      empezarNueva();
      return estado('Publicado. En unos minutos estará en la web.');
    }
    // El borrador se queda abierto, ya como una entrada guardada: lo siguiente se guarda encima.
    for (const img of cuerpo.querySelectorAll('img')) {
      const nombre = nombres.get(img.getAttribute('src'));
      if (nombre) img.dataset.src = nombre;
    }
    pendientes.clear();
    marcarEditando({ categoria: $('categoria').value, base, cabecera: editando?.cabecera || '', titulo: $('titulo').value.trim(), borrador: true });
    estado('Borrador guardado. No sale en la web hasta que le des a Publicar.');
  } catch (err) {
    // El mensaje ya dice qué pasa; lo escrito sigue ahí, y «Guardar» siempre funciona.
    estado(`${err.message} No cierres la pestaña: puedes darle a «Guardar».`, true);
  } finally {
    botones.forEach((b) => (b.disabled = false));
  }
}

$('publicar').addEventListener('click', () => guardar(false));
$('guardarBorrador').addEventListener('click', () => guardar(true));

/* ---------------------------------------------------------------
   Tus entradas: corregir o borrar una ya publicada (solo con contraseña).
   La lista sale de /escribir/entradas.json, que hace el build: una recién
   publicada tarda unos minutos en salir en ella, como en el blog.
   --------------------------------------------------------------- */
let editando = null; // { categoria, base, cabecera, titulo, borrador }
let entradas = [];

// Lo que se ve en el editor: la foto publicada (el src de la entrada se guarda en data-src).
function srcParaVer(src, categoria) {
  if (!/[/:]/.test(src)) return `/posts/${categoria}/${src}`; // las nuevas, al lado de la entrada
  let rel = src.replace(/^https?:\/\/[^/]+/, '').replace(/^\//, '').replace(/^assets\/img\//, '');
  const i = rel.indexOf('/uploads/');
  if (i === -1 && /^https?:/.test(src)) return src;
  if (i !== -1) rel = rel.slice(i + '/uploads/'.length);
  return `/assets/img/${rel.replace(/-\d{2,4}x\d{2,4}(?=\.[a-z]{3,4}$)/i, '').replace(/(\.thumb)?\.(webp|jpe?g|png|gif)$/i, '')}.webp`;
}

const textoDe = (html) => new DOMParser().parseFromString(html, 'text/html').body.textContent;

// Lo que se ve arriba del editor mientras se corrige una entrada o un borrador.
function marcarEditando(e) {
  editando = e;
  $('fecha').disabled = true; // cambiarlas cambiaría la dirección, que Google ya tiene
  $('categoria').disabled = true;
  $('editandoTitulo').textContent = e.titulo;
  $('editandoQue').textContent = e.borrador ? 'Borrador' : 'Corrigiendo';
  $('editandoAyuda').textContent = e.borrador
    ? 'Guardar borrador lo guarda encima; Publicar lo saca en la web.'
    : 'Publicar la guarda encima.';
  $('editando').hidden = false;
  refrescarRuta();
}

function empezarNueva() {
  editando = null;
  $('titulo').value = '';
  cuerpo.innerHTML = '';
  pendientes.clear();
  $('fecha').disabled = false;
  $('categoria').disabled = false;
  $('fecha').value = hoy();
  $('editando').hidden = true;
  refrescarRuta();
}

$('nueva').addEventListener('click', () => {
  if (pendientes.size && !confirm('Las fotos nuevas que no has publicado se pierden. ¿Sigo?')) return;
  empezarNueva();
  estado('');
});

async function editar(e) {
  const hayAlgo = cuerpo.textContent.trim() || cuerpo.querySelector('img');
  if (hayAlgo && !confirm('Lo que tienes en el editor sin publicar se pierde. ¿Abro esta entrada?')) return;
  estado('Abriendo…');
  try {
    const res = await fetch(`/api/entrada?categoria=${encodeURIComponent(e.categoria)}&archivo=${encodeURIComponent(e.archivo)}`);
    if (!res.ok) throw new Error(await mensajeDe(res));
    const { html } = await res.json();

    const borrador = /^<!--\s*borrador\s*-->/m.test(html);
    const limpio = html.replace(/^<!--\s*borrador\s*-->\s*/m, '');
    const cabecera = limpio.match(/^<!--\s*portada:.*?-->\s*/m)?.[0] || '';
    const titulo = limpio.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1]?.trim() || '';
    const resto = limpio.replace(cabecera, '').replace(/<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '');

    olvidarBorrador();
    pendientes.clear();
    $('titulo').value = textoDe(titulo);
    $('fecha').value = e.archivo.slice(0, 10);
    $('categoria').value = e.categoria;
    cuerpo.innerHTML = resto;
    for (const img of cuerpo.querySelectorAll('img')) {
      const src = img.getAttribute('src') || '';
      img.dataset.src = src;
      img.src = srcParaVer(src, e.categoria);
      img.removeAttribute('srcset');
    }
    marcarEditando({ categoria: e.categoria, base: e.archivo.replace(/\.html$/, ''), cabecera, titulo: textoDe(titulo), borrador });
    estado('');
    $('editor').scrollIntoView({ behavior: 'smooth' });
  } catch (err) {
    estado(`No he podido abrirla: ${err.message}`, true);
  }
}

async function borrarEntrada(e, fila) {
  if (!confirm(`¿Borro «${textoDe(e.titulo)}»? Deja de verse en la web. Si te equivocas, Manu la recupera.`)) return;
  estado('Borrando…');
  try {
    const res = await fetch('/api/borrar', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ categoria: e.categoria, archivo: e.archivo }),
    });
    if (!res.ok) throw new Error(await mensajeDe(res));
    entradas = entradas.filter((x) => x !== e);
    fila.remove();
    if (editando?.base === e.archivo.replace(/\.html$/, '')) empezarNueva();
    estado(await mensajeDe(res));
  } catch (err) {
    estado(`No he podido borrarla: ${err.message}`, true);
  }
}

function pintarLista() {
  const busca = $('buscar').value.trim().toLowerCase();
  const lista = $('entradas');
  lista.replaceChildren();
  // Los borradores, arriba.
  const vistas = entradas
    .filter((e) => !busca || textoDe(e.titulo).toLowerCase().includes(busca) || e.archivo.includes(busca))
    .sort((a, b) => Boolean(b.borrador) - Boolean(a.borrador));
  for (const e of vistas.slice(0, busca ? 100 : 15)) {
    const fila = document.createElement('li');
    // Un borrador no está en la web: sin enlace.
    const enlace = e.borrador
      ? Object.assign(document.createElement('span'), { className: 'escritorio__titulo', textContent: `${textoDe(e.titulo)} · borrador` })
      : Object.assign(document.createElement('a'), { href: e.url, target: '_blank', rel: 'noopener', textContent: textoDe(e.titulo) });
    const fecha = Object.assign(document.createElement('span'), { className: 'escritorio__fecha', textContent: e.archivo.slice(0, 10) });
    const editarBtn = Object.assign(document.createElement('button'), { type: 'button', className: 'escritorio__secundario', textContent: 'corregir' });
    const borrarBtn = Object.assign(document.createElement('button'), { type: 'button', className: 'escritorio__secundario', textContent: 'borrar' });
    editarBtn.addEventListener('click', () => editar(e));
    borrarBtn.addEventListener('click', () => borrarEntrada(e, fila));
    fila.append(fecha, enlace, editarBtn, borrarBtn);
    lista.append(fila);
  }
  $('masEntradas').hidden = Boolean(busca) || vistas.length <= 15;
}

async function cargarLista() {
  try {
    entradas = await (await fetch('entradas.json', { cache: 'no-store' })).json();
    $('lista').hidden = false;
    pintarLista();
  } catch {
    /* sin lista: se sigue pudiendo escribir */
  }
}

$('buscar').addEventListener('input', pintarLista);
