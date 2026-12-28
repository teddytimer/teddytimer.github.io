// Guarda la web en el ordenador para que funcione sin internet. La versión la pone el montaje.
const V = 'visorchess-375214ca30', FILES = ["./", "estilo.css", "icono-180.png", "icono-192.png", "icono-512.png", "icono-mask.png", "js/app.js", "js/aspecto.js", "js/biblio.js", "js/chessbase.js", "js/motor.js", "js/muestra.js", "js/partida.js", "js/piezas.webp", "js/piezas3d.js", "js/piezaslib.js", "js/reglas.js", "js/tablero-madera.webp", "js/tablero-marmol.webp", "js/tablero-vinilo.webp", "js/tableros.js", "js/textos.js", "js/traduce.js", "letras/rubik-cyrillic.woff2", "letras/rubik-latin-ext.woff2", "letras/rubik-latin.woff2", "lib/stockfish.js", "lib/stockfish.wasm", "manifest.webmanifest"];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('visorchess-') && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  if (/\.(zip|html)$/.test(u.pathname) && !u.pathname.endsWith('index.html')) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((r) => r || fetch(e.request).catch(() => caches.match('./'))));
});
