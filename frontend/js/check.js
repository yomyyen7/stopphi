// The main flow: message in, result out. Owns the state of the two screens.
import { analyze } from "./api.js";
import { EXAMPLES } from "./examples.js";
import { applyTexts, getLang, setLang, t } from "./i18n.js";
import { readScreenshot } from "./ocr.js";
import { renderResult } from "./result.js";

const MAX_LENGTH = 5000; // same limit as the API
const SLOW_AFTER = 5000; // then explain that the server is waking up
const $ = (id) => document.getElementById(id);

let checked = null;    // { text, analysis, fromScreenshot } shown on the result screen
let fromScreenshot = false; // the text in the form was read from an image
let reading = null;    // AbortController of the screenshot being read
let latestRequest = 0; // only the newest answer may be displayed
let busy = false;
let failed = false;    // the form offers to try again
let slowTimer;

const onResultScreen = () => history.state?.screen === "result" && checked !== null;

function showScreen() {
  const result = onResultScreen();
  $("home").hidden = result;
  $("result").hidden = !result;
  window.scrollTo(0, 0);
}

// Two places can wait for an answer: the form ("form") and the result being translated ("result").
// Each has its own status and error lines, named after it.
const say = (place, kind, key) => { $(`${place}-${kind}`).textContent = key ? t(key) : ""; };

function drawForm() {
  $("submit").disabled = busy;
  $("submit").hidden = reading !== null;
  $("submit").textContent = t(busy ? "checking" : failed ? "retry" : "check");
  $("form").classList.toggle("is-busy", busy);
  $("text").readOnly = busy;
  $("clear").hidden = $("text").value === "";
  for (const button of $("home").querySelectorAll(".btn-sheet, .example")) button.disabled = busy;
}

function settle(place) {
  clearTimeout(slowTimer);
  busy = false;
  say(place, "status");
  drawForm();
}

function clearFailure() {
  failed = false;
  say("form", "error");
  drawForm();
}

export function setMessage(text) {
  $("text").value = text.slice(0, MAX_LENGTH);
  fromScreenshot = false;
  clearFailure();
}

async function run(text, place) {
  const request = ++latestRequest;
  clearTimeout(slowTimer);
  slowTimer = setTimeout(() => say(place, "status", "waking"), SLOW_AFTER);
  busy = true;
  failed = false;
  $("retry").hidden = true;
  say(place, "error");
  drawForm();
  try {
    const analysis = await analyze(text, getLang());
    if (request !== latestRequest) return;
    settle(place);
    checked = { text, analysis, fromScreenshot: place === "form" ? fromScreenshot : checked.fromScreenshot };
    renderResult(checked);
    if (!onResultScreen()) history.pushState({ screen: "result" }, "");
    if ($("result").hidden) {
      showScreen();
      $("verdict").focus({ preventScroll: true });
    }
  } catch (err) {
    if (request !== latestRequest) return;
    failed = place === "form";
    settle(place);
    say(place, "error", `error_${err.kind || "server"}`);
    $("retry").hidden = place !== "result";
  }
}

export function check() {
  const text = $("text").value.trim();
  if (text) return run(text, "form");
  say("form", "error", "empty");
  $("text").focus();
}

// Reads a screenshot, puts its text in the sheet, then checks it like any other message.
export async function checkScreenshot(file) {
  setMessage("");
  const controller = reading = new AbortController();
  busy = true;
  drawForm();
  say("form", "status", "ocrLoading");
  $("reading-progress").removeAttribute("value");
  $("reading").hidden = false;
  let text = "";
  let problem = "";
  try {
    text = await readScreenshot(file, {
      signal: controller.signal,
      onProgress: (share) => {
        if (controller !== reading) return;
        if (!$("reading-progress").hasAttribute("value")) say("form", "status", "ocrReading");
        $("reading-progress").value = share;
      },
    });
  } catch (err) {
    problem = err.kind || "unreadable";
  }
  if (controller !== reading) return; // cancelled
  stopReading();
  if (problem) return say("form", "error", `error_${problem}`);
  $("screenshot-hint").hidden = true;
  setMessage(text);
  fromScreenshot = true;
  return check();
}

function stopReading() {
  reading?.abort();
  reading = null;
  $("reading").hidden = true;
  settle("form");
}

const imageIn = (data) => [...(data?.files ?? [])].find((file) => file.type.startsWith("image/"));

function showExamples() {
  $("examples").replaceChildren(...EXAMPLES[getLang()].map(({ title, kind, text }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "example";
    const label = document.createElement("span");
    label.textContent = title;
    const tag = document.createElement("span");
    tag.className = "example-kind";
    tag.textContent = kind;
    button.append(label, " ", tag);
    button.addEventListener("click", () => { setMessage(text); check(); });
    const item = document.createElement("li");
    item.append(button);
    return item;
  }));
}

async function pasteFromClipboard() {
  try {
    setMessage(await navigator.clipboard.readText());
  } catch {
    say("form", "error", "pasteBlocked");
  }
  $("text").focus();
}

function switchLanguage() {
  const wasBusy = busy;
  setLang(getLang() === "en" ? "fr" : "en");
  showLanguage();
  clearFailure();
  // The API writes the explanation, so it is asked again in the new language.
  if (onResultScreen()) run(checked.text, "result");
  else if (reading) say("form", "status", $("reading-progress").hasAttribute("value") ? "ocrReading" : "ocrLoading");
  else if (wasBusy) check();
}

function showLanguage() {
  applyTexts();
  $("lang").textContent = getLang() === "en" ? "FR" : "EN";
  showExamples();
  drawForm();
}

export function startCheck() {
  showLanguage();
  history.replaceState(null, "", location.pathname);
  setMessage($("text").value); // some browsers restore the text on reload

  $("form").addEventListener("submit", (e) => { e.preventDefault(); check(); });
  $("text").addEventListener("input", clearFailure);
  $("screenshot").addEventListener("click", () => $("screenshot-file").click());
  $("screenshot-file").addEventListener("change", ({ target }) => {
    if (target.files[0]) checkScreenshot(target.files[0]);
    target.value = ""; // the same file can be chosen again
  });
  $("cancel").addEventListener("click", () => { stopReading(); $("screenshot").focus(); });
  $("text").addEventListener("paste", (e) => {
    const image = imageIn(e.clipboardData);
    if (image && !busy) { e.preventDefault(); checkScreenshot(image); }
  });
  $("retry").addEventListener("click", () => run(checked.text, "result"));
  $("paste").addEventListener("click", pasteFromClipboard);
  $("clear").addEventListener("click", () => { setMessage(""); $("text").focus(); });
  $("lang").addEventListener("click", switchLanguage);
  $("again").addEventListener("click", () => { setMessage(""); history.back(); });
  $("edit").addEventListener("click", () => history.back());
  window.addEventListener("popstate", () => {
    latestRequest++; // an answer still on its way must not reopen the result
    stopReading();
    settle("result");
    showScreen();
    if (!onResultScreen()) $("text").focus({ preventScroll: true });
  });
}
