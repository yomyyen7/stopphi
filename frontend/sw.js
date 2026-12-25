// StopPhi service worker: opens the app instantly and receives messages shared from Android.
// Change CACHE whenever a file in SHELL changes, so installed apps update at once.
const CACHE = "stopphi-v18";
const SHARE_CACHE = "stopphi-share"; // same names in js/share.js
const SHARED_MESSAGE = "/shared-message";
const SHARED_IMAGE = "/shared-image";
const SHELL = [
  "/", "/styles.css", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png",
  "/app.js", "/js/api.js", "/js/check.js", "/js/examples.js", "/js/highlight.js", "/js/history.js", "/js/history-view.js", "/js/i18n.js", "/js/icons.js", "/js/install.js", "/js/ocr.js", "/js/result.js", "/js/share.js",
];

self.addEventListener("install", (e) => {
  const files = SHELL.map((path) => new Request(path, { cache: "reload" }));
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(files)));
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((names) =>
    Promise.all(names.filter((n) => n !== CACHE && n !== SHARE_CACHE).map((n) => caches.delete(n)))));
  self.clients.claim();
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  if (e.request.method === "POST" && url.pathname === "/share") {
    e.respondWith(receiveShare(e.request));
  } else if (e.request.method === "GET" && SHELL.includes(url.pathname)) {
    e.respondWith(fromShell(e, url.pathname));
  }
  // Everything else, including /api/, goes straight to the network.
});

// A shared message or screenshot is handed to the page through a local cache: it never reaches
// the server and never appears in a URL or a log.
async function receiveShare(request) {
  const form = await request.formData();
  const text = ["title", "text", "url"].map((name) => form.get(name)).filter(Boolean).join(" ");
  const image = form.get("image");
  await caches.delete(SHARE_CACHE); // an older share that was never opened
  const cache = await caches.open(SHARE_CACHE);
  await cache.put(SHARED_MESSAGE, new Response(text));
  if (image?.size) await cache.put(SHARED_IMAGE, new Response(image));
  return new Response(null, { status: 303, headers: { Location: "/?shared=1" } });
}

// Cached copy first, refreshed in the background: the app opens even while the server sleeps.
// Only the path is requested, so a query string is neither sent nor cached.
async function fromShell(event, path) {
  const cache = await caches.open(CACHE);
  const refresh = fetch(new Request(path, { cache: "no-cache" })).then(async (res) => {
    if (res.ok) await cache.put(path, res.clone());
    return res;
  });
  event.waitUntil(refresh.catch(() => {}));
  return (await cache.match(path)) || refresh;
}
