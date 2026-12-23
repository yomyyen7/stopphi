// Draws the History screen. `open` is called with the check the user wants to see again.
import { clearChecks, disableHistory, enableHistory, forgetCheck, historyEnabled, listChecks } from "./history.js";
import { getLang, t } from "./i18n.js";
import { icon, VERDICT_ICONS } from "./icons.js";

const $ = (id) => document.getElementById(id);

function row(check, open) {
  const { text, analysis, date } = check;
  const li = document.createElement("li");
  li.className = "past";
  li.dataset.verdict = analysis.verdict;

  const show = document.createElement("button");
  show.type = "button";
  show.className = "past-open";
  const extract = document.createElement("span");
  extract.className = "past-text";
  extract.textContent = text;
  const meta = document.createElement("span");
  meta.className = "past-meta";
  const when = new Date(date).toLocaleString(getLang(), { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  meta.textContent = `${t(`verdict_${analysis.verdict}`)} · ${when}`;
  const body = document.createElement("span");
  body.className = "past-body";
  body.append(extract, " ", meta);
  show.append(icon(VERDICT_ICONS[analysis.verdict]), body);
  show.addEventListener("click", () => open(check));

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "tool";
  remove.append(icon("trash"));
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
  $("history-clear").hidden = checks.length === 0;
  $("history-list").replaceChildren(...checks.map((check) => row(check, open)));
}

export function startHistory(open) {
  $("history-enable").addEventListener("click", () => {
    $("history-error").textContent = enableHistory() ? "" : t("historyBlocked");
    renderHistory(open);
    if (historyEnabled()) $("history-title").focus();
  });
  $("history-clear").addEventListener("click", () => {
    clearChecks();
    renderHistory(open);
    $("history-title").focus();
  });
  $("history-disable").addEventListener("click", () => {
    disableHistory();
    renderHistory(open);
    $("history-title").focus();
  });
}
