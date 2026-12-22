// Draws the History screen. `open` is called with the check the user wants to see again.
import { disableHistory, enableHistory, forgetCheck, historyEnabled, listChecks } from "./history.js";
import { getLang, t } from "./i18n.js";

const $ = (id) => document.getElementById(id);

function row(check, open) {
  const { text, analysis, date } = check;
  const li = document.createElement("li");
  li.className = "past";
  li.dataset.verdict = analysis.verdict;

  const show = document.createElement("button");
  show.type = "button";
  show.className = "past-open";
  const verdict = document.createElement("b");
  verdict.textContent = t(`verdict_${analysis.verdict}`);
  const when = document.createElement("time");
  when.dateTime = new Date(date).toISOString();
  when.textContent = new Date(date).toLocaleString(getLang(), { dateStyle: "medium", timeStyle: "short" });
  const extract = document.createElement("span");
  extract.className = "past-text";
  extract.textContent = text;
  show.append(verdict, " ", when, " ", extract);
  show.addEventListener("click", () => open(check));

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "btn btn-quiet";
  remove.textContent = t("delete");
  remove.setAttribute("aria-label", `${t("delete")}: ${text.slice(0, 60)}`);
  remove.addEventListener("click", () => {
    forgetCheck(date);
    renderHistory(open);
    $("history-title").focus();
  });
  li.append(show, remove);
  return li;
}

export function renderHistory(open) {
  const enabled = historyEnabled();
  const checks = listChecks();
  $("history-off").hidden = enabled;
  $("history-on").hidden = !enabled;
  $("history-empty").hidden = checks.length > 0;
  $("history-list").replaceChildren(...checks.map((check) => row(check, open)));
}

export function startHistory(open) {
  $("history-enable").addEventListener("click", () => {
    $("history-error").textContent = enableHistory() ? "" : t("historyBlocked");
    renderHistory(open);
    if (historyEnabled()) $("history-title").focus();
  });
  $("history-disable").addEventListener("click", () => {
    disableHistory();
    renderHistory(open);
    $("history-title").focus();
  });
}
