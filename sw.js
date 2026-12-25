/* Permite abrir Hormiguita sin conexión. Con internet siempre trae la versión más nueva. */
const CACHE = 'hormiguita-1';
const ARCHIVOS = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css', 'fuentes/lilita-one.woff2', 'fuentes/figtree.woff2',
  'iconos/icono.svg', 'iconos/icono-192.png',
  ...['iconos', 'base', 'catalogo', 'analisis', 'datos', 'ejemplo', 'hormigas', 'graficas', 'vistas', 'formularios', 'bienvenida', 'nube', 'app'].map((a) => `js/${a}.js`)
];

self.addEventListener('install', (ev) => {
  ev.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARCHIVOS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (ev) => {
  ev.waitUntil(caches.keys().then((claves) => Promise.all(claves.filter((k) => k.startsWith('hormiguita-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (ev) => {
  const { request } = ev;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  ev.respondWith(fetch(request).then((r) => {
    if (r.ok) { const copia = r.clone(); ev.waitUntil(caches.open(CACHE).then((c) => c.put(request, copia))); }
    return r;
  }).catch(() => caches.match(request, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))));
});
