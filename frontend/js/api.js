// The only place that talks to the StopPhi API (same server as the PWA).

// kind: "offline" (no answer at all), "timeout" or "server" (an answer we cannot use).
export class ApiError extends Error {
  constructor(kind) { super(`StopPhi API: ${kind}`); this.kind = kind; }
}

// The free server sleeps when unused and needs about a minute to wake up, hence the long limit.
export async function analyze(text, lang, limit = 90_000) {
  let res;
  try {
    res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
      signal: AbortSignal.timeout(limit),
    });
  } catch (err) {
    throw new ApiError(err.name === "TimeoutError" ? "timeout" : "offline");
  }
  if (!res.ok) throw new ApiError("server");
  return res.json().catch(() => { throw new ApiError("server"); });
}
