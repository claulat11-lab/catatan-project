// Aplikasi tetap terbuka tanpa internet. Selalu ambil versi terbaru dulu, cadangan dari cache.
const C = 'catatan-project-v11', F = ['./', 'app.css', 'app.js', 'core.js', 'drive.js', 'format.js', 'laporan.js', 'surat.js', 'jadwal.js', 'tiket.js', 'tempat.js', 'darurat.js', 'presentasi.js', 'buku.js', 'konversi.js', 'lama.js', 'slide.js', 'rupa.js', 'config.js', 'vendor/jszip.min.js', 'vendor/docx-preview.min.js', 'vendor/pptxgen.min.js', 'vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs', 'vendor/xlsx.core.min.js', 'aset/laporan-bawaan.docx', 'fonts/plus-jakarta.woff2', 'manifest.webmanifest', 'ikon/192.png', 'privasi.html'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('catatan-project-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope) || /\/darurat\//.test(u.pathname)) return; // data darurat disimpan oleh darurat.js
  const kunci = e.request.mode === 'navigate' && !/privasi/.test(u.pathname) ? './' : e.request;
  e.respondWith((async () => { const c = await caches.open(C), jaring = fetch(e.request).then(r => { if (r.ok) c.put(kunci, r.clone()); return r; }), ada = await c.match(kunci); if (!ada) return jaring; jaring.catch(() => {}); return Promise.race([jaring, new Promise(a => setTimeout(() => a(ada.clone()), 3e3))]).catch(() => ada); })());
});
self.addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(self.clients.matchAll({ type: 'window' }).then(l => { const c = l.find(x => x.url.startsWith(self.registration.scope)); return c ? c.focus() : self.clients.openWindow('./#pekerjaan'); })); });
