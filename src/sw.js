// Keeps the whole game on the device, so it opens without a connection. The build fills in the two lists.
const CACHE = 'prickle-__VERSION__', FILES = ['__FILES__'];

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await Promise.all(FILES.map(async (f) => {
    // Files in assets/ carry a fingerprint in their name, so a copy from an older version is still good.
    const url = new URL(f, self.registration.scope).href, made = f.startsWith('assets/'), old = made && await caches.match(url);
    const got = old || await fetch(url, { cache: made ? 'default' : 'no-cache' });
    if (!got.ok) throw new Error(`${f}: ${got.status}`);
    await cache.put(url, got);
  }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('prickle-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  if (e.request.mode === 'navigate') {
    // The newest page when the network answers soon, the stored one when it does not.
    e.respondWith((async () => {
      const kept = await caches.match(self.registration.scope), late = new Promise((r) => setTimeout(r, kept ? 2500 : 60000));
      const fresh = await Promise.race([fetch(e.request).catch(() => null), late]);
      return fresh?.ok ? fresh : kept || fresh || Response.error();
    })());
    return;
  }
  e.respondWith((async () => (await caches.match(url.origin + url.pathname)) || fetch(e.request))());
});
