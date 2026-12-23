// Optional list of the last checks, kept only in this browser. Off until the user turns it on.
const KEY = "stopphi-history";
const MAX_ITEMS = 10;

function load() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(items) ? items : null;
  } catch { return null; }
}

// Returns false when the browser refuses to store (private mode, storage full or blocked).
function save(items) {
  try { localStorage.setItem(KEY, JSON.stringify(items)); return true; } catch { return false; }
}

export const historyEnabled = () => load() !== null;
export const listChecks = () => load() ?? [];
export const enableHistory = () => historyEnabled() || save([]);

// Turning the history off deletes everything.
export function disableHistory() {
  try { localStorage.removeItem(KEY); } catch { /* nothing could have been stored */ }
}

// Empties the list and keeps the history on.
export const clearChecks = () => save([]);

// The same message checked again replaces its older entry.
export function rememberCheck({ text, lang, analysis, fromScreenshot }, date = Date.now()) {
  const items = load();
  if (!items) return;
  save([{ text, lang, analysis, fromScreenshot, date }, ...items.filter((item) => item.text !== text)].slice(0, MAX_ITEMS));
}

export const forgetCheck = (date) => save(listChecks().filter((item) => item.date !== date));
