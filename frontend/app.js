// StopPhi PWA entry point.
import { check, receiveScreenshot, setMessage, startCheck } from "./js/check.js";
import { startInstall } from "./js/install.js";
import { takeShared } from "./js/share.js";

const shared = takeShared().catch(() => ({})); // storage blocked: the message can still be pasted
startCheck();
startInstall();
shared.then(({ text, image }) => {
  if (image) receiveScreenshot(image);
  else if (text) { setMessage(text); check(); }
});

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
