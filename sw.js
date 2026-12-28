// The helper behind the installed shop app: the shop opens without a connection, from the
// copy of its last visit. With a connection the newest version always comes first, so an
// update needs nothing from the visitor.
// It keeps only what any visitor may see: the page, its files, product photos and, on the live
// site, the published catalogue. Accounts, orders and the admin panel are never kept here.
const MINE = 'zaihome-shop-';
const KEEP = `${MINE}202612281742`;
const PAGE = './';
const CORE = [PAGE, 'app.js?v=202612281742', 'splash.js?v=202612281742', 'styles.css?v=202612281742', 'assets/brand/wordmark-dark.svg', 'assets/brand/icon.png',
  'assets/fonts/lalezar-arabic-400-normal.woff2', 'assets/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2', 'assets/fonts/ibm-plex-sans-arabic-arabic-600-normal.woff2', 'assets/fonts/ibm-plex-sans-arabic-arabic-700-normal.woff2',
  'assets/fonts/ibm-plex-sans-arabic-latin-400-normal.woff2', 'assets/fonts/ibm-plex-sans-arabic-latin-600-normal.woff2', 'assets/fonts/ibm-plex-sans-arabic-latin-700-normal.woff2'];
const base = new URL('./', self.location).pathname;

self.addEventListener('install', (event) => event.waitUntil(caches.open(KEEP).then((cache) => cache.addAll(CORE.map((file) => new Request(file, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (event) => event.waitUntil((async () => {
  // Other sites can share this address (GitHub Pages does), so only this shop's old copies go.
  for (const name of await caches.keys()) if (name.startsWith(MINE) && name !== KEEP) await caches.delete(name);
  await self.clients.claim();
})()));

async function newest(request, key, wait) {
  const cache = await caches.open(KEEP);
  const fresh = fetch(request).then((response) => { if (response.ok && response.type === 'basic' && !response.redirected) cache.put(key, response.clone()); return response; });
  const kept = () => cache.match(key);
  // A very slow connection: after a few seconds the kept copy is shown, if there is one.
  const slow = new Promise((resolve) => { setTimeout(async () => resolve(await kept() || fresh), wait); });
  try { return await Promise.race([fresh, slow]); } catch { return await kept() || Response.error(); }
}
async function keptFirst(request) {
  const cache = await caches.open(KEEP), kept = await cache.match(request);
  if (kept) return kept;
  const response = await fetch(request);
  if (response.ok && response.type === 'basic') cache.put(request, response.clone());
  return response;
}
self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.pathname.startsWith(base)) return;
  const path = url.pathname.slice(base.length);
  if (path === 'admin' || path.startsWith('admin/')) return;
  if (path.startsWith('api/')) {
    if (path === 'api/content') event.respondWith(newest(request, request, 6000));
    else if (/^api\/photo\/[a-f0-9]{32}$/.test(path)) event.respondWith(keptFirst(request));
    return;
  }
  if (request.mode === 'navigate') event.respondWith(newest(request, PAGE, 4000));
  // Files with a version in their address, and pictures and fonts, never change under it.
  else if (url.searchParams.has('v') || path.startsWith('assets/')) event.respondWith(keptFirst(request));
});
