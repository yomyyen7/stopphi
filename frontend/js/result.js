// Draws the result screen from an API answer. No state, no network.
import { getLang, t } from "./i18n.js";

const $ = (id) => document.getElementById(id);

// The API sends one advice text: its first sentence is the thing to do right now.
function splitAdvice(advice) {
  const [, first, rest] = advice.match(/^(.+?[.!?])\s+(.+)$/s) || [null, advice, ""];
  return { first, rest };
}

export function renderResult(text, analysis) {
  const { verdict, score, indicators, explanation, advice } = analysis;
  const { first, rest } = splitAdvice(advice);

  $("result").dataset.verdict = verdict;
  $("verdict").textContent = t(`verdict_${verdict}`);
  $("score").textContent = score.toLocaleString(getLang(), { style: "percent" });
  $("action").textContent = first;
  $("reflex").textContent = rest;
  $("reflex-block").hidden = !rest;
  $("explanation").textContent = explanation;

  $("message-label").textContent = t("messageLabel");
  $("message").textContent = text;

  $("clues-title").textContent = t(verdict === "safe" ? "cluesTitleSafe" : "cluesTitle");
  $("clues").replaceChildren(...indicators.map(({ label }) => {
    const li = document.createElement("li");
    li.textContent = label;
    return li;
  }));
  $("clues-block").hidden = indicators.length === 0;
}
