/*
 * Corner Bistro service worker: keeps the game playable with no network.
 *
 * - On install it saves the page and what the page cannot start without: the built
 *   scripts and styles (read out of index.html), the fonts (read out of the
 *   styles), the icons and the manifest. That takes a moment, so even a short first visit can be opened offline.
 * - The pictures (art/list.json, about 10 MB) follow in the background when the page asks for them. Each carries its own
 *   version, so an update only downloads the ones that changed, and until a new one arrives the old one is shown.
 * - The page itself is fetched network-first, so a new deploy shows up on the
 *   next launch when online. The cached copy is used when offline, when the
 *   server answers with an error, or when the network has not answered within
 *   a few seconds (weak wifi), so the game never sits on a blank screen.
 * - Built assets carry a content hash in their name, so they are cache-first.
 * - All the games share japlanet.github.io, and so share one set of caches.
 *   This worker only ever deletes caches whose names start with its own
 *   prefix, so installing or updating it never wipes another game's offline copy.
 */
const PREFIX = "corner-bistro-";
/** Stamped by tools/render-art.mjs, so that new pictures count as a new worker. */
const ART = "5d98cecbe2";
const CACHE = PREFIX + "v3";
/** Go by address alone: a server's Vary header must not hide a saved file. */
const SAME = { ignoreVary: true };
const SCOPE = new URL(self.registration.scope).pathname;
/** How long the page waits for the network before opening the saved copy. */
const NETWORK_WAIT_MS = 3000;
/** How long a changed picture may take before the old one is shown instead. */
const PICTURE_WAIT_MS = 2000;
const EXTRAS = ["manifest.webmanifest", "favicon.svg", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

function sameOriginUrls(text, base, pattern) {
  const urls = new Set();
  for (const m of text.matchAll(pattern)) {
    try {
      const url = new URL(m[1], base);
      if (url.origin === self.location.origin) urls.add(url.href);
    } catch {}
  }
  return urls;
}
const VITAL = /\.(?:js|css)$/;
const HTML_REFS = /(?:src|href)="([^"]+)"/g;
const CSS_REFS = /url\(\s*['"]?([^'")]+)['"]?\s*\)/g;

async function precache() {
  const cache = await caches.open(CACHE);
  const shell = new URL(SCOPE, self.location.origin).href;
  const page = await fetch(shell, { cache: "no-cache" });
  if (!page.ok) throw new Error(`Could not fetch the game page: ${page.status}`);
  const html = await page.clone().text();

  const urls = sameOriginUrls(html, shell, HTML_REFS);
  for (const name of EXTRAS) urls.add(new URL(name, shell).href);
  // Fonts are named inside the stylesheets, not the page.
  for (const href of [...urls].filter(u => u.endsWith(".css"))) {
    try {
      const css = await (await fetch(href)).text();
      for (const u of sameOriginUrls(css, href, CSS_REFS)) if (u.endsWith(".woff2")) urls.add(u);
    } catch {}
  }
  // The game cannot start without its scripts and styles: if one is missing, give up and try again next visit.
  // Fonts and icons go one by one, so a miss does not stop the rest. The page goes in last, once all it needs is there.
  await Promise.all([...urls].map(u => cache.add(u).catch(e => { if (VITAL.test(u)) throw e; })));
  await cache.put(shell, page);
}

self.addEventListener("install", event => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

/** What is on screen from the start comes first. */
const FIRST = /^(scene|face-|g-|d-|coin|bin|storage)/;
let filling = null;
/** Save every picture that is not saved yet. Can be cut short at any time: the next visit carries on from there. */
async function savePictures() {
  const cache = await caches.open(CACHE);
  const base = new URL("art/", new URL(SCOPE, self.location.origin)).href;
  const list = await (await fetch(base + "list.json", { cache: "no-cache" })).json();
  const want = Object.entries(list).sort(([a], [b]) => FIRST.test(b) - FIRST.test(a)).map(([id, v]) => `${base}${id}.webp?v=${v}`);
  const have = new Set((await cache.keys()).map(r => r.url));
  const queue = want.filter(u => !have.has(u));
  let missed = 0;
  const work = async () => {
    for (let u = queue.shift(); u; u = queue.shift()) {
      try {
        const old = await caches.match(u, SAME);
        await (old ? cache.put(u, old) : cache.add(u));
      } catch { missed++; }
    }
  };
  // Two at a time, so that what is on screen does not have to wait for it.
  await Promise.all([work(), work()]);
  if (missed) return;
  // Only now is nothing older needed any more.
  const live = new Set(want);
  for (const r of await cache.keys()) if (r.url.startsWith(base) && r.url.includes(".webp") && !live.has(r.url)) await cache.delete(r);
  for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
}

self.addEventListener("message", event => {
  if (event.data !== "save-pictures") return;
  filling ??= savePictures().catch(() => undefined).finally(() => { filling = null; });
  event.waitUntil(filling);
});

/** Drop built assets that the newest page no longer uses. */
async function pruneStale(cache, html, shell) {
  const live = sameOriginUrls(html, shell, HTML_REFS);
  const assets = new URL("assets/", shell).href;
  for (const req of await cache.keys()) {
    if (req.url.startsWith(assets) && !req.url.endsWith(".woff2") && !live.has(req.url)) await cache.delete(req);
  }
}

/** Save a new page, but only once every script and style it names is saved too: half an update would not open offline. */
async function keep(cache, fresh, shell) {
  const html = await fresh.clone().text();
  const vital = [...sameOriginUrls(html, shell, HTML_REFS)].filter(u => VITAL.test(u));
  await Promise.all(vital.map(async u => (await cache.match(u, SAME)) || cache.add(u)));
  await cache.put(shell, fresh);
  await pruneStale(cache, html, shell);
}

async function page(event) {
  const cache = await caches.open(CACHE);
  const shell = new URL(SCOPE, self.location.origin).href;
  const network = fetch(shell, { cache: "no-cache" });
  // Even if the saved copy is shown first, let the download finish so the next launch is up to date.
  event.waitUntil(network.then(fresh => fresh.ok && keep(cache, fresh.clone(), shell)).catch(() => undefined));

  const timeout = new Promise(resolve => setTimeout(resolve, NETWORK_WAIT_MS, null));
  const first = await Promise.race([network, timeout]).catch(() => null);
  if (first && first.ok) return first;
  const saved = (await cache.match(shell, SAME)) || (await cache.match(shell + "index.html", SAME));
  if (saved) return saved;
  // Nothing saved yet: all there is left to do is wait for the network, error page or not.
  return network.catch(() => Response.error());
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, SAME);
  if (cached) return cached;
  const fresh = await fetch(request);
  if (fresh.ok) cache.put(request, fresh.clone()).catch(() => undefined);
  return fresh;
}

/** A picture: the right version if there is one, or an older one when the network is slow or gone. */
async function picture(event) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const saved = await cache.match(request, SAME);
  if (saved) return saved;
  const network = fetch(request).then(async fresh => {
    if (fresh.ok) await cache.put(request, fresh.clone()).catch(() => undefined); // Storage may be full: show it all the same.
    return fresh;
  });
  event.waitUntil(network.catch(() => undefined));
  const old = await caches.match(request, { ignoreVary: true, ignoreSearch: true });
  if (!old) return network;
  const timeout = new Promise(resolve => setTimeout(resolve, PICTURE_WAIT_MS, null));
  const first = await Promise.race([network, timeout]).catch(() => null);
  return first && first.ok ? first : old;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request, SAME);
  const refresh = fetch(request)
    .then(fresh => {
      if (fresh.ok) cache.put(request, fresh.clone()).catch(() => undefined);
      return fresh;
    })
    .catch(() => cached);
  return cached || refresh;
}

self.addEventListener("fetch", event => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;
  // The "Check for update" button asks the website for the current page; never cache or answer that.
  if (url.searchParams.has("update-check")) return;

  if (request.mode === "navigate") {
    event.respondWith(page(event));
  } else if (url.pathname.startsWith(SCOPE + "assets/")) {
    event.respondWith(cacheFirst(request));
  } else if (url.pathname.startsWith(SCOPE + "art/") && url.pathname.endsWith(".webp")) {
    event.respondWith(picture(event));
  } else {
    event.respondWith(staleWhileRevalidate(request));
  }
});
