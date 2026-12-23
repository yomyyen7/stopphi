// Draws the result screen from an API answer. No state, no network.
import { annotate } from "./highlight.js";
import { getLang, t } from "./i18n.js";
import { CLUE_ICONS, icon, VERDICT_ICONS } from "./icons.js";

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

// The message, with each clue marked by the icon it has in the list below.
function annotatedMessage({ segments, order }) {
  let rank = 0;
  return segments.map(({ text, numbers }) => {
    if (!numbers.length) return document.createTextNode(text);
    // The end of the passage and its icons stay on the same line.
    const mark = element("mark", text.slice(0, -3));
    const ending = element("span", text.slice(-3), "keep-together");
    ending.append(...numbers.map((n) => icon(CLUE_ICONS[order[n - 1]])));
    mark.append(ending);
    mark.style.setProperty("--rank", Math.min(rank++, 5)); // marks appear one after the other
    return mark;
  });
}

// The clues in the order of the message, then those with no passage to show.
function clueItems(indicators, order) {
  const rank = ({ key }) => (order.includes(key) ? order.indexOf(key) : order.length);
  return [...indicators].sort((a, b) => rank(a) - rank(b)).map((clue) => {
    const li = element("li", "", "clue");
    li.append(icon(CLUE_ICONS[clue.key] ?? "alert"), element("span", clue.label));
    return li;
  });
}

export function renderResult({ text, analysis, fromScreenshot }) {
  const { verdict, score, indicators, explanation, explanation_source: source, advice } = analysis;
  const { first, rest } = splitAdvice(advice);

  $("result").dataset.verdict = verdict;
  $("verdict").textContent = t(`verdict_${verdict}`);
  $("verdict-icon").setAttribute("href", `#i-${VERDICT_ICONS[verdict]}`);
  $("ring").style.strokeDasharray = `${score * 100} 100`;
  $("score").textContent = score.toLocaleString(getLang(), { style: "percent" });
  $("action").textContent = first;
  $("reflex").textContent = rest;
  $("reflex-block").hidden = !rest;
  $("explanation").textContent = explanation;
  $("explanation").hidden = source === "template"; // it only repeats the verdict and the number of clues

  const annotated = annotate(text, indicators.map(({ key }) => key));
  $("message-label").textContent = t(fromScreenshot ? "messageLabelScreenshot" : "messageLabel");
  $("message").replaceChildren(...annotatedMessage(annotated));
  $("clues").replaceChildren(...clueItems(indicators, annotated.order));
  $("clues").hidden = indicators.length === 0;
  $("clues-title").textContent = t(verdict === "safe" ? "cluesTitleSafe" : "cluesTitle");
  $("no-clue").textContent = t(verdict === "safe" ? "noClueSafe" : "noClue");
  $("no-clue").hidden = indicators.length > 0;
}
