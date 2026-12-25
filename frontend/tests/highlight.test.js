import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { annotate, PATTERNS } from "../js/highlight.js";

const marks = (text, keys) => annotate(text, keys).segments.filter((s) => s.numbers.length).map((s) => [s.text, ...s.numbers]);

test("patterns are the same as the back end's", () => {
  const python = readFileSync(new URL("../../backend/app/indicators.py", import.meta.url), "utf8");
  const block = python.slice(python.indexOf("_PATTERNS = {"), python.indexOf("_COMPILED"));
  const backend = Object.fromEntries([...block.matchAll(/^\s+"(\w+)": r"(.*)",$/gm)].map(([, key, rx]) => [key, rx]));
  assert.ok(Object.keys(backend).length >= 10);
  assert.deepEqual(PATTERNS, backend);
});

test("clues are numbered in reading order and marked whole", () => {
  const text = "Congratulations! You won $500. Claim now: bit.ly/gift-xx";
  assert.deepEqual(marks(text, ["short_link", "prize", "urgency", "money_amount"]),
    [["Congratulations", 1], ["won", 1], ["$500", 2], ["now", 3], ["bit.ly/gift-xx", 4]]);
  assert.deepEqual(annotate(text, ["short_link", "prize", "urgency", "money_amount"]).order,
    ["prize", "money_amount", "urgency", "short_link"]);
});

test("segments always give the original text back", () => {
  for (const text of ["", "no clue", "Pay $1,000 now!", "a\n<b>code</b>\n(bit.ly/x), é 👋 code"]) {
    assert.equal(annotate(text, Object.keys(PATTERNS)).segments.map((s) => s.text).join(""), text);
  }
});

test("only the clues found by the API are marked", () => {
  assert.deepEqual(marks("Send your code now", ["urgency"]), [["now", 1]]);
  assert.deepEqual(marks("Send your code now", []), []);
  assert.deepEqual(marks("Send your code now", ["unknown_key"]), []);
});

test("a link is marked without the punctuation around it", () => {
  assert.deepEqual(marks("Go (https://wave-gift.xyz/a?b=1).", ["link"]), [["https://wave-gift.xyz/a?b=1", 1]]);
  assert.deepEqual(marks("Ouvrez «cutt.ly/pkg», vite", ["short_link"]), [["cutt.ly/pkg", 1]]);
});

test("amounts and accented words are marked whole", () => {
  assert.deepEqual(marks("Pay $1,000. Merci", ["money_amount"]), [["$1,000", 1]]);
  assert.deepEqual(marks("Compte bloqué, remboursez 25 000 F", ["account_threat", "wrong_transfer", "money_amount"]),
    [["bloqué", 1], ["remboursez", 2], ["25 000 F", 3]]);
});

test("a clue covered by a longer passage shares its number spot only when it has no other", () => {
  assert.deepEqual(marks("Open bit.ly/gift", ["short_link", "prize"]), [["bit.ly/gift", 1, 2]]);
  assert.deepEqual(marks("A gift: bit.ly/gift", ["short_link", "prize"]), [["gift", 1], ["bit.ly/gift", 2]]);
});

test("digits inside a link are not marked as a phone number", () => {
  const text = "Essaie voir https://shuob.buzz/DDaic/ci-fr?1225909401426575864&t=1798210182 ou appelle le 07 07 12 34 56";
  assert.deepEqual(marks(text, ["link", "phone_number"]),
    [["https://shuob.buzz/DDaic/ci-fr?1225909401426575864&t=1798210182", 1], ["07 07 12 34 56", 2]]);
  for (const link of ["shuob.buzz/1225909401426575864", "shuob.buzz?1225909401426575864"]) {
    assert.deepEqual(marks(`Va sur ${link} ou appelle le 07 07 12 34 56`, ["link", "phone_number"]),
      [[link, 1], ["07 07 12 34 56", 2]]);
  }
});

test("the web-address rule is the same as the back end's", () => {
  const python = readFileSync(new URL("../../backend/app/indicators.py", import.meta.url), "utf8");
  const js = readFileSync(new URL("../js/highlight.js", import.meta.url), "utf8");
  assert.equal(js.match(/URL_RX = String\.raw`(.*)`;/)[1], python.match(/_URL = re\.compile\(r"(.*)", re\.IGNORECASE\)/)[1]);
});
