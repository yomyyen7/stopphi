// Invites the user to add StopPhi to the home screen once they have completed a first check.
// The Guide offers it at any time.
// Android and desktop Chrome: the browser hands over its install dialog, which must follow a tap.
// iPhone and iPad: no such dialog exists, so the two taps to make are shown instead.
const KEY = "stopphi-install-later";
const WAIT = 7 * 24 * 3600 * 1000; // after "not now", stay quiet for a week
const $ = (id) => document.getElementById(id);

let browserDialog = null;
let available = false; // this browser can install the app
let checkedOnce = false;

const installed = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const isApple = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); // recent iPads

function refusedRecently() {
  try { return Date.now() - Number(localStorage.getItem(KEY)) < WAIT; } catch { return false; }
}

function close() { $("install").hidden = true; }

function later() {
  close();
  try { localStorage.setItem(KEY, Date.now()); } catch { /* it will simply be offered again */ }
}

function offer() {
  if (available && checkedOnce && !refusedRecently()) $("install").hidden = false;
}

function makeAvailable() {
  available = true;
  $("install-guide").hidden = false; // stays available in the Guide after a refusal
  offer();
}

// The panel stays hidden on the result screen (see styles.css), so it appears on the next one.
export function offerAfterCheck() {
  if (checkedOnce) return;
  checkedOnce = true;
  offer();
}

async function install() {
  if (!browserDialog) { $("install").hidden = false; return; } // Apple: show the steps again
  const dialog = browserDialog;
  browserDialog = null; // the browser accepts it only once
  available = false;
  $("install-guide").hidden = true;
  close();
  dialog.prompt();
  const { outcome } = await dialog.userChoice;
  if (outcome === "dismissed") later();
}

export function startInstall() {
  if (installed()) return;
  $("install-now").addEventListener("click", install);
  $("install-guide").addEventListener("click", install);
  $("install-later").addEventListener("click", later);
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // our panel replaces the browser's own banner
    browserDialog = e;
    makeAvailable();
  });
  window.addEventListener("appinstalled", () => { available = false; $("install-guide").hidden = true; close(); });
  if (isApple()) {
    $("install-now").hidden = true;
    $("install-steps").hidden = false;
    $("install-text").hidden = true;
    makeAvailable();
  }
}
