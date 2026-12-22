// StopPhi PWA entry point.
import { check, checkScreenshot, setMessage, startCheck } from "./js/check.js";
import { takeShared } from "./js/share.js";

const shared = takeShared().catch(() => ({})); // storage blocked: the message can still be pasted
startCheck();
shared.then(({ text, image }) => {
  if (image) checkScreenshot(image);
  else if (text) { setMessage(text); check(); }
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
