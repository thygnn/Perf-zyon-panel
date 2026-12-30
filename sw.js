const CACHE_NAME = 'perfuzyon-v2';

// Önbelleğe alınacak dosyalar
const ASSETS = [
  './perfuzyon-panel.html',
  './manifest.json',
  'https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Instrument+Serif:ital@0;1&family=DM+Sans:wght@300;400;500;600&display=swap'
];

// Kurulum: tüm dosyaları önbelleğe al
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Google Fonts CORS kısıtlaması olabileceğinden hataları yut
      return Promise.allSettled(
        ASSETS.map(url => cache.add(url).catch(() => {}))
      );
    }).then(() => self.skipWaiting())
  );
});

// Aktivasyon: eski cache'leri temizle
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k === 'perfuzyon-v1').map(k => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

// Fetch: önce cache, yoksa network, hata varsa cache
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => {
      if (cached) return cached;

      return fetch(event.request).then(response => {
        // Sadece geçerli GET isteklerini önbelleğe al
        if (
          event.request.method === 'GET' &&
          response &&
          response.status === 200
        ) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Network yok, cache'de de yok — HTML için fallback
        if (event.request.destination === 'document') {
          return caches.match('./perfuzyon-panel.html');
        }
      });
    })
  );
});
