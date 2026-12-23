import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanText } from "../js/ocr.js";

test("wrapped lines become one message, screen noise is removed", () => {
  assert.equal(cleanText("9:41\n\nVotre compte sera\nsuspendu. Envoyez votre code\nsecret\n\n09:40 PM\n—\n\nMerci\n"),
    "Votre compte sera suspendu. Envoyez votre code secret\nMerci");
  assert.equal(cleanText(" \n~ .\n"), "");
});
