// Giữ một bản trên máy để mở được khi mất mạng.
// Trang: lấy bản mới trên mạng trước, quá 3 giây hoặc mất mạng thì dùng bản đã giữ.
// Phông và biểu tượng: dùng bản đã giữ trước. Đổi nội dung phông/biểu tượng thì tăng số bản.
const KHO = 'linhlam-1';
const SAN = ['./', 'manifest.webmanifest', 'icons/icon-192.png',
  'fonts/gentium-400-latin.woff2', 'fonts/gentium-400-latin-ext.woff2', 'fonts/gentium-400-vietnamese.woff2',
  'fonts/gentium-400i-latin.woff2', 'fonts/gentium-400i-latin-ext.woff2', 'fonts/gentium-700-latin.woff2',
  'fonts/plex-cond-500-latin.woff2', 'fonts/plex-cond-500-vietnamese.woff2',
  'fonts/plex-cond-700-latin.woff2', 'fonts/plex-cond-700-vietnamese.woff2'];

self.addEventListener('install', e => e.waitUntil(caches.open(KHO).then(c => c.addAll(SAN)).then(() => self.skipWaiting())));

// Tên miền github.io dùng chung nhiều trang, nên chỉ dọn kho của riêng trang này.
self.addEventListener('activate', e => e.waitUntil(caches.keys()
  .then(ks => Promise.all(ks.filter(k => k.startsWith('linhlam-') && k !== KHO).map(k => caches.delete(k))))
  .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  if (r.mode === 'navigate') return e.respondWith(trang(r));
  if (/\/(fonts|icons)\//.test(u.pathname)) e.respondWith(caches.match(r).then(m => m || lay(r)));
});

async function lay(r, khoa) {
  const res = await fetch(r);
  if (res.ok) { const c = await caches.open(KHO); await c.put(khoa || r, res.clone()); }
  return res;
}
async function trang(r) {
  const cu = await caches.match('./');
  if (!cu) return lay(r, './');
  const mang = lay(r, './');
  mang.catch(() => {});
  const cho = new Promise(ok => setTimeout(() => ok(cu), 3000));
  try { const res = await Promise.race([mang, cho]); return res.ok ? res : cu; } catch { return cu; }
}
