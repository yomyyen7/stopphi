import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { EXAMPLES } from "../js/examples.js";
import { PATTERNS } from "../js/highlight.js";
import { CLUE_ICONS, VERDICT_ICONS } from "../js/icons.js";
import { TEXTS } from "../js/i18n.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("English and French have the same texts, none empty", () => {
  assert.deepEqual(Object.keys(TEXTS.fr), Object.keys(TEXTS.en));
  for (const texts of Object.values(TEXTS)) for (const [key, value] of Object.entries(texts)) assert.ok(value, key);
});

test("every text key used in the page exists", () => {
  for (const [, key] of read("../index.html").matchAll(/data-i18n(?:-\w+)?="(\w+)"/g)) assert.ok(TEXTS.en[key], key);
});

test("every module is available offline", () => {
  const worker = read("../sw.js");
  for (const file of readdirSync(new URL("../js", import.meta.url))) assert.ok(worker.includes(`"/js/${file}"`), file);
});

test("every icon used is drawn, and every clue has one", () => {
  const page = read("../index.html");
  assert.deepEqual(Object.keys(CLUE_ICONS).sort(), Object.keys(PATTERNS).sort());
  const names = [
    ...Object.values(CLUE_ICONS), ...Object.values(VERDICT_ICONS), ...Object.values(EXAMPLES).flat().map((e) => e.icon),
    ...[...page.matchAll(/href="#i-(\w+)"/g)].map(([, name]) => name),
  ];
  for (const name of names) assert.ok(page.includes(`<symbol id="i-${name}"`), name);
});
