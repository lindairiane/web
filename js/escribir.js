/* Editor para escribir entradas del blog desde el navegador.
   Las fotos se convierten a WebP aquí mismo, con el conversor de imgToWeb.
   Dos maneras de publicar:
   - con clave (token de GitHub): un único commit con la entrada y sus fotos;
   - sin clave, como en El mundo de las Jordis: «Guardar» descarga la entrada
     y sus fotos, ya con su nombre, y se suben juntas a posts/<categoría>/
     desde la página de GitHub que se abre con el enlace.
   Las fotos van al lado de la entrada: 2026-12-09_titulo-1.webp. */

const { repo, rama, web } = window.CONFIG;
const API = `https://api.github.com/repos/${repo}`;
const CLAVE = 'li-clave';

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

function pedir(ruta, opciones = {}) {
  return fetch(`${API}${ruta}`, {
    ...opciones,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${sessionActual()}`,
      ...opciones.headers,
    },
  }).then(async (res) => {
    if (!res.ok) {
      const detalle = await res.json().catch(() => ({}));
      throw new Error(detalle.message || `Error ${res.status}`);
    }
    return res.json();
  });
}

let clave = null;
const sessionActual = () => clave;

/* ---------------------------------------------------------------
   Puerta de entrada
   --------------------------------------------------------------- */
async function entrar(valor) {
  clave = valor;

  // Comprobamos aquí que la clave además deja escribir: más vale enterarse al
  // entrar que después de haber escrito una entrada entera.
  const repositorio = await pedir('');
  if (!repositorio.permissions?.push) {
    throw new Error('esa clave solo deja leer, no publicar');
  }

  try {
    localStorage.setItem(CLAVE, valor);
  } catch {
    /* navegador sin almacenamiento: valdrá solo para esta sesión */
  }
  abrirEditor(true);
}

// conClave: publica directamente. Sin clave: solo «Guardar» y subirlo a mano.
function abrirEditor(conClave) {
  $('puerta').hidden = true;
  $('editor').hidden = false;
  $('salir').hidden = !conClave;
  $('publicar').hidden = !conClave;
  // Sin clave, «Guardar» es el botón principal.
  $('descargar').className = conClave ? 'escritorio__secundario' : 'boton';
  $('fecha').value = hoy();
  refrescarRuta();
  recuperarBorrador();
}

$('sinClave').addEventListener('click', () => abrirEditor(false));

$('entrar').addEventListener('click', async () => {
  const error = $('errorPuerta');
  error.hidden = true;
  try {
    await entrar($('token').value.trim());
  } catch (err) {
    error.textContent = `No he podido entrar: ${err.message}`;
    error.hidden = false;
    clave = null;
  }
});

$('token').addEventListener('keydown', (e) => e.key === 'Enter' && $('entrar').click());

$('salir').addEventListener('click', () => {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    /* nada que borrar */
  }
  location.reload();
});

// Si ya entró alguna vez, directo al editor.
try {
  const guardada = localStorage.getItem(CLAVE);
  if (guardada) entrar(guardada).catch(() => localStorage.removeItem(CLAVE));
} catch {
  /* sin almacenamiento: se pide la clave */
}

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
function nombresDeFotos(base) {
  const nombres = new Map(); // url temporal → nombre
  for (const img of cuerpo.querySelectorAll('img')) {
    const src = img.getAttribute('src');
    if (pendientes.has(src) && !nombres.has(src)) nombres.set(src, `${base}-${nombres.size + 1}.webp`);
  }
  return nombres;
}

// Pasa el contenteditable a HTML limpio: fuera divs sueltos y estilos del navegador.
function cuerpoLimpio(nombres) {
  const copia = cuerpo.cloneNode(true);

  copia.querySelectorAll('*').forEach((el) => {
    el.removeAttribute('style');
    el.removeAttribute('class');
    if (el.tagName === 'DIV') {
      const p = document.createElement('p');
      p.innerHTML = el.innerHTML;
      el.replaceWith(p);
    }
    if (el.tagName === 'B') el.replaceWith(Object.assign(document.createElement('strong'), { innerHTML: el.innerHTML }));
    if (el.tagName === 'I') el.replaceWith(Object.assign(document.createElement('em'), { innerHTML: el.innerHTML }));
  });

  // Las fotos apuntan todavía al blob temporal: a su nombre, al lado de la entrada.
  copia.querySelectorAll('img').forEach((img) => {
    const nombre = nombres.get(img.getAttribute('src'));
    if (nombre) img.setAttribute('src', nombre);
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
  const slug = slugificar($('titulo').value) || 'sin-titulo';
  const fecha = $('fecha').value || hoy();
  $('ruta').textContent = `${web}/${fecha.slice(0, 4)}/${fecha.slice(5, 7)}/${fecha.slice(8, 10)}/${slug}/`;
}

$('titulo').addEventListener('input', refrescarRuta);
$('fecha').addEventListener('change', refrescarRuta);

// La entrada y sus fotos, ya con el nombre que tienen que tener.
function ficherosDeLaEntrada() {
  const titulo = $('titulo').value.trim();
  const base = `${$('fecha').value || hoy()}_${slugificar(titulo)}`;
  const nombres = nombresDeFotos(base);
  return [
    { nombre: `${base}.html`, blob: new Blob([`<h1>${titulo}</h1>\n\n${cuerpoLimpio(nombres)}\n`], { type: 'text/html' }) },
    ...[...nombres].map(([src, nombre]) => ({ nombre, blob: pendientes.get(src) })),
  ];
}

/* Sin clave, como en El mundo de las Jordis: se descargan la entrada y sus
   fotos, y se suben juntas a su carpeta desde GitHub (el enlace la abre). Con
   clave, sirve de salida de emergencia si GitHub no deja publicar. */
$('descargar').addEventListener('click', async () => {
  if (!$('titulo').value.trim()) return estado('Ponle un título.', true);
  if (!cuerpo.textContent.trim() && !cuerpo.querySelector('img')) return estado('La entrada está vacía.', true);

  const ficheros = ficherosDeLaEntrada();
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

$('publicar').addEventListener('click', async () => {
  const titulo = $('titulo').value.trim();
  const fecha = $('fecha').value || hoy();
  const categoria = $('categoria').value;
  const slug = slugificar(titulo);

  if (!titulo) return estado('Ponle un título.', true);
  if (!cuerpo.textContent.trim()) return estado('La entrada está vacía.', true);

  const rutaEntrada = `posts/${categoria}/${fecha}_${slug}.html`;
  const boton = $('publicar');
  boton.disabled = true;

  try {
    // ¿Existe ya una entrada con ese nombre?
    const existe = await fetch(`${API}/contents/${rutaEntrada}?ref=${rama}`, {
      headers: { authorization: `Bearer ${clave}` },
    }).then((r) => r.ok);
    if (existe && !confirm('Ya hay una entrada con ese título y esa fecha. ¿La reemplazo?')) {
      boton.disabled = false;
      return estado('');
    }

    // Los ficheros que van en este commit: la entrada y sus fotos, en su carpeta.
    const ficheros = [];
    for (const f of ficherosDeLaEntrada()) {
      ficheros.push({ ruta: `posts/${categoria}/${f.nombre}`, base64: bytesABase64(await f.blob.arrayBuffer()) });
    }

    estado('Subiendo…');
    const ref = await pedir(`/git/ref/heads/${rama}`);
    const commitPadre = await pedir(`/git/commits/${ref.object.sha}`);

    const arbol = [];
    for (const [i, f] of ficheros.entries()) {
      estado(`Subiendo ${i + 1} de ${ficheros.length}…`);
      const blob = await pedir('/git/blobs', {
        method: 'POST',
        body: JSON.stringify({ content: f.base64, encoding: 'base64' }),
      });
      arbol.push({ path: f.ruta, mode: '100644', type: 'blob', sha: blob.sha });
    }

    const nuevoArbol = await pedir('/git/trees', {
      method: 'POST',
      body: JSON.stringify({ base_tree: commitPadre.tree.sha, tree: arbol }),
    });

    const commit = await pedir('/git/commits', {
      method: 'POST',
      body: JSON.stringify({
        message: `Nueva entrada: ${titulo}`,
        tree: nuevoArbol.sha,
        parents: [ref.object.sha],
      }),
    });

    await pedir(`/git/refs/heads/${rama}`, {
      method: 'PATCH',
      body: JSON.stringify({ sha: commit.sha }),
    });

    estado('Publicado. En un minuto estará en la web.');
    $('titulo').value = '';
    cuerpo.innerHTML = '';
    pendientes.clear();
    olvidarBorrador();
    refrescarRuta();
  } catch (err) {
    estado(`No se ha podido publicar: ${err.message}`, true);
  } finally {
    boton.disabled = false;
  }
});
