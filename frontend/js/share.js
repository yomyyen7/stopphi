// Android share: the service worker leaves the message in a local cache (same names in sw.js).
// It is read once, then deleted.
export async function takeSharedMessage() {
  const params = new URLSearchParams(location.search);
  if (location.search) history.replaceState(null, "", location.pathname);
  // Apps installed before the private share still use the URL.
  const fromUrl = ["title", "text", "url"].map((name) => params.get(name)).filter(Boolean).join(" ");
  if (fromUrl || !("caches" in window)) return fromUrl;
  const cache = await caches.open("stopphi-share");
  const stored = await cache.match("/shared-message");
  await cache.delete("/shared-message");
  return stored && params.has("shared") ? stored.text() : "";
}
