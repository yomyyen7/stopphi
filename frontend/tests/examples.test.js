import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { EXAMPLES } from "../js/examples.js";

const trainingData = readFileSync(new URL("../../data/messages.csv", import.meta.url), "utf8");

test("four complete examples per language, never seen in training", () => {
  assert.deepEqual(Object.keys(EXAMPLES), ["en", "fr"]);
  for (const examples of Object.values(EXAMPLES)) {
    assert.equal(examples.length, 4);
    for (const { icon, title, text } of examples) {
      assert.ok(icon && title && text && text.length <= 5000);
      assert.ok(!trainingData.includes(text), text);
    }
  }
});
