// Android share: the service worker leaves the message or the screenshot in a local cache
// (same names in sw.js). It is read once, then deleted.
export async function takeShared() {
  const params = new URLSearchParams(location.search);
  if (location.search) history.replaceState(null, "", location.pathname);
  // Apps installed before the private share still use the URL.
  const fromUrl = ["title", "text", "url"].map((name) => params.get(name)).filter(Boolean).join(" ");
  if (fromUrl || !("caches" in window)) return { text: fromUrl, image: null };
  const cache = await caches.open("stopphi-share");
  const [text, image] = await Promise.all(["/shared-message", "/shared-image"].map((key) => cache.match(key)));
  await caches.delete("stopphi-share");
  if (!params.has("shared")) return { text: "", image: null };
  return { text: text ? await text.text() : "", image: image ? await image.blob() : null };
}
