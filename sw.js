/* Service worker sederhana: cache cangkang aplikasi agar bisa dibuka offline.
   Data CSV Google Sheets TIDAK di-cache di sini (aplikasi sudah menyimpan data
   terakhir di localStorage). Ubah VERSI setiap kali index.html diperbarui. */
const VERSI = 'stok-busari-v1';
const CANGKANG = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const HOST_LIB = ['cdnjs.cloudflare.com'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(CANGKANG)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== VERSI).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Data Google Sheets: selalu ke jaringan, jangan di-cache.
  if (url.hostname.endsWith('google.com') || url.hostname.endsWith('googleusercontent.com')) return;

  // Pustaka dari cdnjs: pakai cache dulu, perbarui di latar belakang.
  if (HOST_LIB.includes(url.hostname)) {
    e.respondWith(
      caches.open(VERSI).then((c) =>
        c.match(req).then((hit) => {
          const dariJaringan = fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
          return hit || dariJaringan;
        })
      )
    );
    return;
  }

  // Berkas aplikasi sendiri: jaringan dulu, cache sebagai cadangan offline.
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(req)
        .then((res) => { const salinan = res.clone(); caches.open(VERSI).then((c) => c.put(req, salinan)); return res; })
        .catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
  }
});
