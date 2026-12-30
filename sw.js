// PoliGlota Studio v4.0 — Offline-First Service Worker (caches ALL assets & JSON data)
const CACHE_NAME = 'poliglota-studio-v4-1-3';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './favicon.svg',
  './icon-192.png',
  './icon-512.png',
  './css/styles.css',
  './js/app.js',
  './js/state.js',
  './js/audio.js',
  './js/dictionary.js',
  './js/radio.js',
  './js/transcribe.js',
  './js/router.js',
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
  './js/views/readings.js',
  './js/views/exams.js',
  './js/views/media.js',
  './js/data/en.json',
  './js/data/zh.json',
  './js/data/ko.json',
  './js/data/fr.json',
  './js/data/conv_en.json',
  './js/data/conv_zh.json',
  './js/data/conv_ko.json',
  './js/data/conv_fr.json',
  './js/data/lab_en.json',
  './js/data/lab_zh.json',
  './js/data/lab_ko.json',
  './js/data/lab_fr.json',
  './js/data/readings.json',
  './js/data/cognates.json',
  './js/data/exams.json',
  './js/data/media.json',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request).then((cached) =>
      cached ||
      fetch(event.request).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
    )
  );
});
