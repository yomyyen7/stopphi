// Draws the result screen from an API answer. No state, no network.
import { annotate } from "./highlight.js";
import { getLang, t } from "./i18n.js";

const $ = (id) => document.getElementById(id);

// The API sends one advice text: its first sentence is the thing to do right now.
function splitAdvice(advice) {
  const [, first, rest] = advice.match(/^(.+?[.!?])\s+(.+)$/s) || [null, advice, ""];
  return { first, rest };
}

function element(tag, text, className = "") {
  const el = document.createElement(tag);
  el.textContent = text; // never innerHTML: the message comes from a stranger
  el.className = className;
  return el;
}

// The message, with each clue marked and numbered.
function annotatedMessage(segments) {
  let rank = 0;
  return segments.map(({ text, numbers }) => {
    if (!numbers.length) return document.createTextNode(text);
    // The end of the passage and its numbers stay on the same line.
    const mark = element("mark", text.slice(0, -3));
    const ending = element("span", text.slice(-3), "keep-together");
    mark.append(ending);
    mark.style.setProperty("--rank", Math.min(rank++, 5)); // marks appear one after the other
    for (const n of numbers) {
      // Drawn by CSS, so "$500" marked 2 is never copied or read aloud as "$5002".
      const badge = element("sup", "", "number");
      badge.dataset.n = n;
      badge.setAttribute("aria-hidden", "true");
      ending.append(badge);
    }
    return mark;
  });
}

// The clues in the order of their numbers, then those with no passage to show.
function clueItems(indicators, order) {
  const rank = ({ key }) => (order.includes(key) ? order.indexOf(key) : order.length);
  return [...indicators].sort((a, b) => rank(a) - rank(b)).map((clue) => {
    const li = element("li", "");
    const numbered = order.includes(clue.key);
    li.append(element("span", numbered ? rank(clue) + 1 : "", numbered ? "number" : "number number-none"), element("span", clue.label));
    return li;
  });
}

export function renderResult({ text, analysis, fromScreenshot }) {
  const { verdict, score, indicators, explanation, advice } = analysis;
  const { first, rest } = splitAdvice(advice);

  $("result").dataset.verdict = verdict;
  $("verdict").textContent = t(`verdict_${verdict}`);
  $("score").textContent = score.toLocaleString(getLang(), { style: "percent" });
  $("action").textContent = first;
  $("reflex").textContent = rest;
  $("reflex-block").hidden = !rest;
  $("explanation").textContent = explanation;

  $("message-label").textContent = t(fromScreenshot ? "messageLabelScreenshot" : "messageLabel");
  const { segments, order } = annotate(text, indicators.map(({ key }) => key));
  $("message").replaceChildren(...annotatedMessage(segments));
  $("clues").replaceChildren(...clueItems(indicators, order));
  $("clues").hidden = indicators.length === 0;
  $("clues-title").textContent = t(verdict === "safe" ? "cluesTitleSafe" : "cluesTitle");
  $("no-clue").textContent = t(verdict === "safe" ? "noClueSafe" : "noClue");
  $("no-clue").hidden = indicators.length > 0;
}
