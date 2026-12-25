// The main flow: message in, result out. Owns the state of the app and which screen is visible.
import { analyze } from "./api.js";
import { EXAMPLES } from "./examples.js";
import { rememberCheck } from "./history.js";
import { renderHistory, startHistory } from "./history-view.js";
import { applyTexts, getLang, setLang, t } from "./i18n.js";
import { icon } from "./icons.js";
import { offerAfterCheck } from "./install.js";
import { readerReady, readScreenshot } from "./ocr.js";
import { renderResult } from "./result.js";

const MAX_LENGTH = 5000; // same limit as the API
const SLOW_AFTER = 5000; // then explain that the server is waking up
const $ = (id) => document.getElementById(id);

const results = [];    // { text, lang, analysis, fromScreenshot }, in memory only; history.state holds an index
let checked = null;    // the one on the result screen
let fromScreenshot = false; // the text in the form was read from an image
let reading = null;    // AbortController of the screenshot being read
let waitingImage = null; // screenshot waiting for the user to accept the reader download
let latestRequest = 0; // only the newest answer may be displayed
let busy = false;
let failed = false;    // the form offers to try again
let slowTimer;

const onResultScreen = () => !$("result").hidden;

// The address decides the screen, so Back, Forward and links all work the same way.
// "#/how" and not "#how": the browser would scroll to the element with that id.
function currentScreen() {
  if (location.hash === "#/history" || location.hash === "#/how") return location.hash.slice(2);
  checked = results[history.state?.result] ?? null; // null after a reload: back to the form
  return checked ? "result" : "home";
}

function showScreen() {
  const screen = currentScreen();
  for (const id of ["home", "result", "history", "how"]) $(id).hidden = id !== screen;
  for (const link of $("nav").children) {
    if (link.dataset.screen === (screen === "result" ? "home" : screen)) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  if (screen === "result") {
    renderResult(checked);
    // The API writes the explanation, so it is asked again if the language has changed since.
    if (checked.lang !== getLang()) run(checked.text, "result");
  }
  if (screen === "history") renderHistory(openResult);
  window.scrollTo(0, 0);
  return screen;
}

function openResult(result) {
  history.pushState({ result: results.push(result) - 1 }, "", location.pathname);
  showScreen();
  $("verdict").focus({ preventScroll: true });
}

// Leaving a screen: an answer still on its way must not change the next one.
function cancelPending() {
  latestRequest++;
  stopReading();
  settle("result");
  say("result", "error");
  $("retry").hidden = true;
}

function openForm(text) {
  cancelPending();
  history.pushState(null, "", location.pathname);
  showScreen();
  setMessage(text);
  $("text").focus({ preventScroll: true });
}

// Two places can wait for an answer: the form ("form") and the result being translated ("result").
// Each has its own status and error lines, named after it.
const say = (place, kind, key) => { $(`${place}-${kind}`).textContent = key ? t(key) : ""; };

function drawForm() {
  $("submit").disabled = busy;
  $("submit").hidden = reading !== null || waitingImage !== null;
  $("reader-ask").hidden = waitingImage === null;
  $("submit-label").textContent = t(busy ? "checking" : failed ? "retry" : "check");
  $("form").classList.toggle("is-busy", busy);
  $("text").readOnly = busy;
  $("clear").hidden = $("text").value === "";
  for (const button of $("home").querySelectorAll(".tool, .example")) button.disabled = busy;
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
  waitingImage = null;
  say("form", "status");
  clearFailure();
}

async function run(text, place) {
  const request = ++latestRequest;
  const lang = getLang();
  clearTimeout(slowTimer);
  slowTimer = setTimeout(() => say(place, "status", "waking"), SLOW_AFTER);
  busy = true;
  failed = false;
  $("retry").hidden = true;
  say(place, "error");
  say(place, "status", place === "result" && "checking"); // the form shows it on its button
  drawForm();
  try {
    const analysis = await analyze(text, lang);
    if (request !== latestRequest) return;
    settle(place);
    if (place === "form") openResult({ text, lang, analysis, fromScreenshot });
    else renderResult(Object.assign(checked, { lang, analysis }));
    rememberCheck(checked);
    offerAfterCheck();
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

// The first screenshot needs a download, which can cost mobile data: the user decides.
export function receiveScreenshot(file) {
  if (readerReady()) return readImage(file);
  stopReading();
  setMessage("");
  waitingImage = file;
  drawForm();
  $("reader-download").focus();
}

// Reads a screenshot and puts its text in the form. Nothing is sent until the user taps Check.
async function readImage(file) {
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
  setMessage(text);
  fromScreenshot = true;
  say("form", "status", "ocrReview");
  $("submit").focus();
}

function stopReading() {
  reading?.abort();
  reading = null;
  waitingImage = null;
  $("reading").hidden = true;
  settle("form");
}

const imageIn = (data) => [...(data?.files ?? [])].find((file) => file.type.startsWith("image/"));

function showExamples() {
  $("examples").replaceChildren(...EXAMPLES[getLang()].map(({ icon: name, title, text }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "example";
    const label = document.createElement("span");
    label.textContent = title;
    button.append(icon(name), label);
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
  if (!$("history").hidden) renderHistory(openResult);
  if (onResultScreen()) run(checked.text, "result");
  else if (reading) say("form", "status", $("reading-progress").hasAttribute("value") ? "ocrReading" : "ocrLoading");
  else if (wasBusy) check();
  else if (fromScreenshot && $("form-status").textContent) say("form", "status", "ocrReview");
}

function showLanguage() {
  applyTexts();
  $("lang-code").textContent = getLang() === "en" ? "FR" : "EN";
  showExamples();
  drawForm();
}

export function startCheck() {
  showLanguage();
  setMessage($("text").value); // some browsers restore the text on reload

  $("form").addEventListener("submit", (e) => { e.preventDefault(); check(); });
  $("text").addEventListener("input", clearFailure);
  $("screenshot").addEventListener("click", () => $("screenshot-file").click());
  $("screenshot-file").addEventListener("change", ({ target }) => {
    if (target.files[0]) receiveScreenshot(target.files[0]);
    target.value = ""; // the same file can be chosen again
  });
  $("reader-download").addEventListener("click", () => readImage(waitingImage));
  $("reader-cancel").addEventListener("click", () => { stopReading(); $("screenshot").focus(); });
  $("cancel").addEventListener("click", () => { stopReading(); $("screenshot").focus(); });
  $("text").addEventListener("paste", (e) => {
    const image = imageIn(e.clipboardData);
    if (image && !busy) { e.preventDefault(); receiveScreenshot(image); }
  });
  // The address drives the screens, so the skip link moves the focus without changing it.
  $("skip").addEventListener("click", (e) => { e.preventDefault(); $("main").focus(); });
  $("retry").addEventListener("click", () => run(checked.text, "result"));
  $("paste").addEventListener("click", pasteFromClipboard);
  $("clear").addEventListener("click", () => { setMessage(""); $("text").focus(); });
  $("lang").addEventListener("click", switchLanguage);
  $("again").addEventListener("click", () => openForm(""));
  $("edit").addEventListener("click", () => openForm(checked.text));
  window.addEventListener("popstate", () => {
    cancelPending();
    const screen = showScreen();
    const target = { home: "nav", result: "verdict", history: "history-title", how: "how-title" }[screen];
    $(target).focus({ preventScroll: true });
  });
  startHistory(openResult);
  history.replaceState(null, "", location.pathname + location.hash);
  showScreen();
}
