// Keeps the app itself on the device, so that it also opens in a parking garage: the page, its code, its type. Nothing of the company is
// kept here: everything under /api goes to the server, always.
const shelf = 'masroof-1';
/** Their names change with their content, so what is here is right for ever. */
const lasting = /^\/(_expo|assets)\//;

self.addEventListener('install', (event) => {
  event.waitUntil(store().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== 'GET' || origin !== location.origin || pathname.startsWith('/api/'))
    return;
  if (lasting.test(pathname)) event.respondWith(fromShelf(request));
  // Every address of the app is the same page.
  else if (request.mode === 'navigate') event.respondWith(fromNet(request, '/'));
  else if (/\.\w+$/.test(pathname)) event.respondWith(fromNet(request, pathname));
});

/** The type is loaded before this file listens for the first time, so the page tells its names. */
self.addEventListener('message', (event) => {
  event.waitUntil(
    caches.open(shelf).then(async (kept) => {
      for (const file of event.data) if (!(await kept.match(file))) await kept.add(file);
    }),
  );
});

/** The page and everything it names. What an older version has named goes away. */
async function store() {
  const page = await fetch('/', { cache: 'no-cache' });
  const named = (await page.clone().text()).matchAll(/(?:src|href)="(\/[^"]+)"/g);
  // Each once: a style sheet stands there twice, and a cache refuses the whole list then.
  const names = [...new Set(Array.from(named, ([, name]) => name))];
  const kept = await caches.open(shelf);
  for (const request of await kept.keys()) {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/_expo/') && !names.includes(pathname)) await kept.delete(request);
  }
  await kept.addAll(names);
  await kept.put('/', page);
}

async function fromShelf(request) {
  const kept = await caches.open(shelf);
  const there = await kept.match(request);
  if (there) return there;
  const answer = await fetch(request);
  if (answer.ok) await kept.put(request, answer.clone());
  return answer;
}

/** The newest, or what is here when nobody answers. */
async function fromNet(request, name) {
  const kept = await caches.open(shelf);
  try {
    const answer = await fetch(request);
    if (name !== '/' && answer.ok) await kept.put(name, answer.clone());
    if (name === '/') void refresh(kept, answer.clone());
    return answer;
  } catch (error) {
    const there = await kept.match(name);
    if (there) return there;
    throw error;
  }
}

/** A new version of the app was published: the whole of it is fetched, so that it is complete also without a network. */
async function refresh(kept, page) {
  const before = await kept.match('/');
  if (page.ok && (await page.text()) !== (await before?.text())) await store();
}
