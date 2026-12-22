// Runs sw.js in a sandbox with a fake network and fake caches.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const ORIGIN = "https://stopphi.test";
const source = readFileSync(new URL("../sw.js", import.meta.url), "utf8");
const absolute = (r) => new URL(typeof r === "string" ? r : r.url, ORIGIN).href;

function startWorker() {
  const stores = new Map();
  const network = [];
  const listeners = {};
  const caches = {
    async open(name) {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        put: async (key, res) => void store.set(absolute(key), res),
        match: async (key) => store.get(absolute(key))?.clone(),
        addAll: async () => {},
      };
    },
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
  };
  class LocalRequest extends Request {
    constructor(input, init) { super(typeof input === "string" ? new URL(input, ORIGIN) : input, init); }
  }
  vm.runInNewContext(source, {
    self: { addEventListener: (type, fn) => { listeners[type] = fn; }, skipWaiting() {}, clients: { claim() {} }, location: { origin: ORIGIN } },
    caches, URL, Response, Request: LocalRequest,
    fetch: async (r) => { network.push(absolute(r)); return new Response("ok"); },
  });
  async function send(request) {
    let response;
    const pending = [];
    listeners.fetch({ request, respondWith: (p) => { response = p; }, waitUntil: (p) => pending.push(p) });
    const result = await response;
    await Promise.all(pending);
    return result;
  }
  return { send, stores, network };
}

test("a shared message stays on the device and out of the URL", async () => {
  const sw = startWorker();
  const body = new FormData();
  body.set("text", "secret message");
  const res = await sw.send(new Request(`${ORIGIN}/share`, { method: "POST", body }));
  assert.equal(res.status, 303);
  assert.equal(new URL(res.headers.get("location"), ORIGIN).href, `${ORIGIN}/?shared=1`);
  assert.deepEqual(sw.network, []);
  assert.equal(await sw.stores.get("stopphi-share").get(`${ORIGIN}/shared-message`).text(), "secret message");
});

test("a shared screenshot stays on the device", async () => {
  const sw = startWorker();
  const body = new FormData();
  body.set("image", new Blob(["pixels"], { type: "image/png" }), "shot.png");
  const res = await sw.send(new Request(`${ORIGIN}/share`, { method: "POST", body }));
  assert.equal(res.status, 303);
  assert.deepEqual(sw.network, []);
  assert.equal(await sw.stores.get("stopphi-share").get(`${ORIGIN}/shared-image`).text(), "pixels");
});

test("an old install sharing through the URL does not leak the message", async () => {
  const sw = startWorker();
  const res = await sw.send(new Request(`${ORIGIN}/?text=secret`));
  assert.equal(await res.text(), "ok");
  assert.deepEqual(sw.network, [`${ORIGIN}/`]);
  for (const store of sw.stores.values()) for (const key of store.keys()) assert.ok(!key.includes("?"), key);
});

test("the API and other pages are not intercepted", async () => {
  const sw = startWorker();
  assert.equal(await sw.send(new Request(`${ORIGIN}/docs`)), undefined);
  assert.equal(await sw.send(new Request(`${ORIGIN}/api/health`)), undefined);
  assert.equal(await sw.send(new Request(`${ORIGIN}/api/analyze`, { method: "POST", body: "{}" })), undefined);
});
