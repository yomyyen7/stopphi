// The main flow: message in, result out. Owns the state of the two screens.
import { analyze } from "./api.js";
import { applyTexts, getLang, setLang, t } from "./i18n.js";
import { renderResult } from "./result.js";

const MAX_LENGTH = 5000; // same limit as the API
const $ = (id) => document.getElementById(id);

let checked = "";      // message shown on the result screen
let latestRequest = 0; // only the newest answer may be displayed

const onResultScreen = () => history.state?.screen === "result" && checked !== "";

function showScreen() {
  const result = onResultScreen();
  $("home").hidden = result;
  $("result").hidden = !result;
  window.scrollTo(0, 0);
}

function setBusy(busy) {
  $("submit").disabled = busy;
  $("submit").textContent = t(busy ? "checking" : "check");
  $("text").readOnly = busy;
  $("paste").disabled = $("clear").disabled = busy;
}

export function setMessage(text) {
  $("text").value = text.slice(0, MAX_LENGTH);
  $("clear").hidden = $("text").value === "";
  $("form-error").textContent = "";
}

async function run(text, errorId) {
  const request = ++latestRequest;
  $(errorId).textContent = "";
  setBusy(true);
  try {
    const analysis = await analyze(text, getLang());
    if (request !== latestRequest) return;
    checked = text;
    renderResult(text, analysis);
    if (!onResultScreen()) history.pushState({ screen: "result" }, "");
    if ($("result").hidden) {
      showScreen();
      $("verdict").focus({ preventScroll: true });
    }
  } catch {
    if (request === latestRequest) $(errorId).textContent = t("error");
  } finally {
    if (request === latestRequest) setBusy(false);
  }
}

export function check() {
  const text = $("text").value.trim();
  if (text) return run(text, "form-error");
  $("form-error").textContent = t("empty");
  $("text").focus();
}

async function pasteFromClipboard() {
  try {
    setMessage(await navigator.clipboard.readText());
  } catch {
    $("form-error").textContent = t("pasteBlocked");
  }
  $("text").focus();
}

function switchLanguage() {
  const busy = $("submit").disabled;
  setLang(getLang() === "en" ? "fr" : "en");
  applyTexts();
  updateLanguageButton();
  $("form-error").textContent = "";
  // The API writes the explanation, so it is asked again in the new language.
  if (onResultScreen()) run(checked, "result-error");
  else if (busy) check();
}

const updateLanguageButton = () => { $("lang").textContent = getLang() === "en" ? "FR" : "EN"; };

export function startCheck() {
  applyTexts();
  updateLanguageButton();
  history.replaceState(null, "", location.pathname);
  setMessage($("text").value); // some browsers restore the text on reload

  $("form").addEventListener("submit", (e) => { e.preventDefault(); check(); });
  $("text").addEventListener("input", () => {
    $("clear").hidden = $("text").value === "";
    $("form-error").textContent = "";
  });
  $("paste").addEventListener("click", pasteFromClipboard);
  $("clear").addEventListener("click", () => { setMessage(""); $("text").focus(); });
  $("lang").addEventListener("click", switchLanguage);
  $("again").addEventListener("click", () => { setMessage(""); history.back(); });
  window.addEventListener("popstate", () => {
    latestRequest++; // an answer still on its way must not reopen the result
    setBusy(false);
    showScreen();
    if (!onResultScreen()) $("text").focus({ preventScroll: true });
  });
}
