/* Hormiguita sin conexión: abre al instante con lo guardado y, si hay internet, revisa si algo cambió.
   Los archivos se guardan en juegos completos, para que nunca se mezclen dos versiones.
   No hay número de versión que actualizar: basta con subir los archivos nuevos. */
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fuentes/lilita-one.woff2', 'fuentes/figtree.woff2',
  'iconos/icono.svg', 'iconos/icono-180.png', 'iconos/icono-192.png',
  'js/iconos.js', 'js/base.js', 'js/catalogo.js', 'js/analisis.js', 'js/datos.js', 'js/ejemplo.js', 'js/hormigas.js', 'js/graficas.js',
  'js/vistas.js', 'js/formularios.js', 'js/instalar.js', 'js/bienvenida.js', 'js/nube.js', 'js/app.js'
];
const INDICE = 'hormiguita-indice'; // anota cuál juego de archivos está en uso

const enUso = async () => {
  const nombre = await (await (await caches.open(INDICE)).match('en-uso'))?.text();
  return nombre ? caches.open(nombre) : null;
};

const iguales = (a, b) => {
  if (!b || a.byteLength !== b.byteLength) return false;
  const [x, y] = [new Uint8Array(a), new Uint8Array(b)];
  return x.every((n, i) => n === y[i]);
};

const trae = async () => {
  const nuevos = await Promise.all(ARCHIVOS.map(async (ruta) => {
    const r = await fetch(ruta, { cache: 'no-cache' });
    if (!r.ok || r.type !== 'basic') throw new Error(`${ruta}: ${r.status}`);
    return { ruta, datos: await r.arrayBuffer(), tipo: r.headers.get('content-type') };
  }));
  const antes = await enUso();
  if (antes) {
    const mismos = await Promise.all(nuevos.map(async ({ ruta, datos }) => iguales(datos, await (await antes.match(ruta))?.arrayBuffer())));
    if (mismos.every(Boolean)) return;
  }
  const nombre = `hormiguita-${Date.now()}`;
  const juego = await caches.open(nombre);
  // Se guardan sin la caducidad que puso el servidor: con ella, el navegador reutiliza por su cuenta archivos de la versión anterior.
  await Promise.all(nuevos.map(({ ruta, datos, tipo }) => juego.put(ruta, new Response(datos, { headers: { 'content-type': tipo, 'cache-control': 'no-cache' } }))));
  await (await caches.open(INDICE)).put('en-uso', new Response(nombre)); // hasta aquí se estrena, ya completo
  if (antes) for (const c of await clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage('version-nueva');
};
let revision = null;
const revisa = () => (revision ??= trae().finally(() => { revision = null; }));
const intenta = () => revisa().catch(() => { /* sin conexión o a medias: se queda con lo que ya tenía */ });

// Los juegos viejos se borran al rato, por si otra pestaña los estaba leyendo.
const limpia = async () => {
  const nombre = await (await (await caches.open(INDICE)).match('en-uso'))?.text();
  for (const k of await caches.keys()) if (/^hormiguita-\d+$/.test(k) && k !== nombre && Date.now() - Number(k.slice(11)) > 6e5) await caches.delete(k);
};

self.addEventListener('install', (ev) => ev.waitUntil(revisa().then(() => self.skipWaiting())));
self.addEventListener('activate', (ev) => ev.waitUntil(limpia().then(() => self.clients.claim())));
self.addEventListener('message', (ev) => { if (ev.data === 'revisa') ev.waitUntil(intenta()); });
self.addEventListener('fetch', (ev) => {
  const { request } = ev;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  const abre = request.mode === 'navigate';
  if (abre) ev.waitUntil(intenta().then(limpia));
  ev.respondWith((async () => {
    const juego = await enUso();
    const guardado = await juego?.match(request, { ignoreSearch: true, ignoreVary: true });
    if (guardado) return guardado;
    try { return await fetch(request); } catch (error) {
      const portada = abre && await juego?.match('index.html');
      if (portada) return portada;
      throw error;
    }
  })());
});
