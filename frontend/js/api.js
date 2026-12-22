// The only place that talks to the StopPhi API (same server as the PWA).
export async function analyze(text, lang) {
  const res = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text, lang }),
  });
  if (!res.ok) throw new Error(`API error ${res.status}`);
  return res.json();
}
