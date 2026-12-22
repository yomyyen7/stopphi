// StopPhi PWA entry point.
import { check, setMessage, startCheck } from "./js/check.js";
import { takeSharedMessage } from "./js/share.js";

const shared = takeSharedMessage().catch(() => ""); // storage blocked: the message can still be pasted
startCheck();
shared.then((text) => { if (text) { setMessage(text); check(); } });

if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
