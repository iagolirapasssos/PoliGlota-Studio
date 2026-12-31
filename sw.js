// PoliGlota Studio 5 — guarda o app inteiro para funcionar sem internet
const VERSION = 'poliglota-5.3.0';
const ASSETS = [
  './', './index.html', './manifest.json', './favicon.svg', './icon-192.png', './icon-512.png', './css/styles.css',
  './fonts/icons.woff2', './fonts/atkinson.woff2', './fonts/bricolage.woff2',
  ...['app', 'state', 'content', 'router', 'ui', 'a11y', 'speech', 'compare', 'chat', 'exercise', 'radio', 'dictionary', 'ratings', 'nostr', 'native', 'vendor/nostr', 'vendor/hanzi-writer.min'].map((f) => `./js/${f}.js`),
  ...['home', 'learn', 'lesson', 'talk', 'practice', 'quiz', 'flashcards', 'mine', 'progress', 'settings', 'lab', 'readings', 'exams', 'dictionary', 'media', 'apps', 'poly'].map((f) => `./js/views/${f}.js`),
  ...['en', 'es', 'fr', 'zh', 'ko'].flatMap((l) => [`./js/data/${l}.json`, `./js/data/course_${l}.json`, `./js/data/lab_${l}.json`]),
  ...['readings', 'cognates', 'exams', 'media'].map((f) => `./js/data/${f}.json`),
];

self.addEventListener('install', (event) => {
  // cache: 'reload' evita guardar arquivos velhos do cache do navegador numa versão nova.
  event.waitUntil(caches.open(VERSION)
    .then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('poliglota-') && k !== VERSION).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  // Páginas: tenta a rede para receber versões novas; sem internet, usa a cópia.
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).catch(() => caches.match('./index.html')));
    return;
  }
  event.respondWith(caches.open(VERSION).then(async (c) => (await c.match(request)) || fetch(request)));
});
