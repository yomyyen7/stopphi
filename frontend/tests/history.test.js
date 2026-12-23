import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { clearChecks, disableHistory, enableHistory, forgetCheck, historyEnabled, listChecks, rememberCheck } from "../js/history.js";

let store;
beforeEach(() => {
  store = new Map();
  globalThis.localStorage = {
    getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v), removeItem: (k) => void store.delete(k),
  };
});
const result = (text) => ({ text, lang: "en", analysis: { verdict: "safe" }, fromScreenshot: false });

test("nothing is stored until the user turns the history on", () => {
  rememberCheck(result("hello"), 1);
  assert.equal(historyEnabled(), false);
  assert.equal(store.size, 0);
});

test("keeps the ten latest checks, one per message", () => {
  enableHistory();
  for (let i = 1; i <= 12; i++) rememberCheck(result(`m${i}`), i);
  rememberCheck(result("m5"), 13);
  assert.deepEqual(listChecks().map((c) => c.text), ["m5", "m12", "m11", "m10", "m9", "m8", "m7", "m6", "m4", "m3"]);
  forgetCheck(13);
  assert.equal(listChecks()[0].text, "m12");
});

test("deleting all empties the list and keeps the history on", () => {
  enableHistory();
  rememberCheck(result("hello"), 1);
  clearChecks();
  assert.deepEqual(listChecks(), []);
  assert.equal(historyEnabled(), true);
});

test("turning it off deletes everything", () => {
  enableHistory();
  rememberCheck(result("hello"), 1);
  disableHistory();
  assert.equal(store.size, 0);
});

test("damaged or blocked storage never breaks the app", () => {
  store.set("stopphi-history", "{oops");
  assert.deepEqual(listChecks(), []);
  globalThis.localStorage.setItem = () => { throw new Error("blocked"); };
  assert.equal(enableHistory(), false);
});
