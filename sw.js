// Dilim Dilim: çevrimdışı çalışma. Uygulamayı güncellediğinde SURUM değerini artır.
const SURUM = 'dilim-dilim-v21';
const KABUK = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
  'fonts/Baloo2.ttf',
  'fonts/Figtree.ttf'
];
const FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(KABUK)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== SURUM).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Yazı tipleri: önce önbellek, yoksa ağdan alıp sakla
  if (FONT.test(req.url)) {
    e.respondWith(
      caches.open(SURUM).then(c => c.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok || res.type === 'opaque') c.put(req, res.clone());
        return res;
      })))
    );
    return;
  }
  if (url.origin !== self.location.origin) return;

  // Sayfa açılışı: önbellekteki index.html hemen gelir, arkada güncellenir
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.open(SURUM).then(c => c.match('index.html').then(hit => {
        const net = fetch(req).then(res => { if (res.ok) c.put('index.html', res.clone()); return res; }).catch(() => hit);
        return hit || net;
      }))
    );
    return;
  }

  // Diğer dosyalar: önce önbellek, arkada güncelle
  e.respondWith(
    caches.open(SURUM).then(c => c.match(req, { ignoreSearch: true }).then(hit => {
      const net = fetch(req).then(res => { if (res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
      return hit || net;
    }))
  );
});
