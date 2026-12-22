import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { analyze } from "../js/api.js";

const realFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = realFetch; });
const failsWith = (kind) => (err) => err.kind === kind;

test("returns the analysis", async () => {
  globalThis.fetch = async () => Response.json({ verdict: "safe" });
  assert.deepEqual(await analyze("hi", "en"), { verdict: "safe" });
});

test("tells the three kinds of failure apart", async () => {
  globalThis.fetch = async () => { throw new TypeError("Failed to fetch"); };
  await assert.rejects(analyze("hi", "en"), failsWith("offline"));

  globalThis.fetch = async () => new Response("Bad gateway", { status: 502 });
  await assert.rejects(analyze("hi", "en"), failsWith("server"));
  globalThis.fetch = async () => new Response("<html>waking up</html>");
  await assert.rejects(analyze("hi", "en"), failsWith("server"));

  const pending = setTimeout(() => {}, 5000); // keeps Node alive while the request hangs
  globalThis.fetch = (_, { signal }) => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason)));
  await assert.rejects(analyze("hi", "en", 20), failsWith("timeout"));
  clearTimeout(pending);
});
