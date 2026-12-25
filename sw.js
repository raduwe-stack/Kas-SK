/* Service worker: membuat aplikasi bisa dibuka cepat & tetap tampil walau sinyal hilang.
   Data transaksi TIDAK disimpan di sini — selalu diambil langsung dari Google Sheets. */
const CACHE = 'kas-cafe-v4.4b'; // v4.3: hapus/arsip bahan, setoran & riwayat ringkas; v4.2: opname per kategori & aset; v4.1: presensi pulang & jadwal
const SHELL = ['./', 'index.html', 'styles.css', 'printer.js', 'laporan.js', 'app.js', 'config.js', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/logo.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Jangan pernah cache API Google Apps Script
  if (url.hostname.includes('script.google') || url.hostname.includes('googleusercontent')) return;

  // File aplikasi & CDN: tampilkan dari cache, perbarui diam-diam di belakang
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(req, { ignoreSearch: url.origin === location.origin });
    const network = fetch(req).then((res) => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || network;
  }));
});
