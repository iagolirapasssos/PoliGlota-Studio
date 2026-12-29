const CACHE_NAME = 'poliglota-studio-v4';
const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './css/styles.css',
  './js/app.js',
  './js/router.js',
  './js/state.js',
  './js/audio.js',
  './js/dictionary.js',
  './js/ui.js',
  './js/views/dashboard.js',
  './js/views/language.js',
  './js/views/unit.js',
  './js/views/dialogues.js',
  './js/views/dictionary.js',
  './js/views/lab.js',
  './js/views/flashcards.js',
  './js/views/quiz.js',
  './js/views/progress.js',
  './js/views/settings.js',
  './js/views/roadmap.js',
  './js/views/conversation.js',
  './js/data/en.json',
  './js/data/zh.json',
  './js/data/ko.json',
  './js/data/fr.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(SHELL_ASSETS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Network-first with cache fallback so updates arrive quickly and offline still works
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});
