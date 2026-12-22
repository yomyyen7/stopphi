// StopPhi PWA front-end.
// API_URL: empty when the PWA is served by the FastAPI server (same origin).
const API_URL = "";

const I18N = {
  en: {
    skip: "Skip to the message box",
    switchLang: "Passer en français",
    tagline: "Stop scams before you send.",
    title: "Is this message a scam?",
    subtitle: "Paste a suspicious SMS or WhatsApp message. StopPhi checks it in seconds.",
    label: "Message to check",
    placeholder: "Paste the message here…",
    paste: "Paste",
    clear: "Clear",
    check: "Check message",
    checking: "Checking…",
    verdictKicker: "Verdict",
    scamRisk: "Scam risk",
    redFlags: "Red flags found",
    reflex: "Right reflex",
    footer: "StopPhi does not store your messages. To explain a verdict, the text (with phone numbers and e-mails hidden) is sent to our AI provider, Adaption. Built for ForgeHacks 2026.",
    verdict: { scam: "SCAM", suspicious: "SUSPICIOUS", safe: "LOOKS SAFE" },
    error: "Could not check the message. Please try again.",
  },
  fr: {
    skip: "Aller à la zone du message",
    switchLang: "Switch to English",
    tagline: "Stoppez l'arnaque avant d'envoyer.",
    title: "Ce message est-il une arnaque ?",
    subtitle: "Collez un SMS ou un message WhatsApp suspect. StopPhi le vérifie en quelques secondes.",
    label: "Message à vérifier",
    placeholder: "Collez le message ici…",
    paste: "Coller",
    clear: "Effacer",
    check: "Vérifier le message",
    checking: "Vérification…",
    verdictKicker: "Verdict",
    scamRisk: "Risque d'arnaque",
    redFlags: "Indices repérés",
    reflex: "Bon réflexe",
    footer: "StopPhi n'enregistre pas vos messages. Pour expliquer un verdict, le texte (numéros et e-mails masqués) est envoyé à notre fournisseur d'IA, Adaption. Créé pour ForgeHacks 2026.",
    verdict: { scam: "ARNAQUE", suspicious: "SUSPECT", safe: "FIABLE" },
    error: "Impossible de vérifier le message. Réessayez.",
  },
};

// Verdict icons (inline SVG paths, drawn with currentColor).
const ICONS = {
  scam: '<path d="M6 6l12 12M18 6L6 18" />',
  suspicious: '<path d="M12 5v9M12 19h.01" />',
  safe: '<path d="M5 12.5l4.5 4.5L19 7" />',
};

let lang = (() => {
  try { return localStorage.getItem("stopphi-lang") || "en"; } catch { return "en"; }
})();

const $ = (id) => document.getElementById(id);
const submitLabel = () => $("submit").querySelector("span");

function applyLang() {
  const t = I18N[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t[el.dataset.i18n]; });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t[el.dataset.i18nPlaceholder]; });
  document.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t[el.dataset.i18nAria]); });
  $("lang").textContent = lang === "en" ? "FR" : "EN";
}

$("lang").addEventListener("click", () => {
  lang = lang === "en" ? "fr" : "en";
  try { localStorage.setItem("stopphi-lang", lang); } catch {}
  applyLang();
  if (!$("result").hidden && $("text").value.trim()) check();
});

$("paste").addEventListener("click", async () => {
  try { $("text").value = await navigator.clipboard.readText(); } catch {}
  $("text").focus();
});

$("clear").addEventListener("click", () => {
  $("text").value = "";
  $("result").hidden = true;
  $("error").hidden = true;
  $("text").focus();
});

$("form").addEventListener("submit", (e) => { e.preventDefault(); check(); });

async function check() {
  const text = $("text").value.trim();
  if (!text) return;
  const t = I18N[lang];
  const btn = $("submit");
  btn.disabled = true; submitLabel().textContent = t.checking; $("error").hidden = true;
  try {
    const r = await fetch(`${API_URL}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, lang }),
    });
    if (!r.ok) throw new Error(r.status);
    show(await r.json());
  } catch (err) {
    $("error").textContent = t.error; $("error").hidden = false;
  } finally {
    btn.disabled = false; submitLabel().textContent = t.check;
  }
}

function show(data) {
  const t = I18N[lang];
  const box = $("result");
  const pct = Math.round(data.score * 100);
  box.className = `card result ${data.verdict}`;
  $("verdict-icon").innerHTML = `<svg viewBox="0 0 24 24">${ICONS[data.verdict] || ""}</svg>`;
  $("verdict-label").textContent = t.verdict[data.verdict];
  $("score").textContent = `${pct}%`;
  $("meter-fill").style.width = "0";
  requestAnimationFrame(() => { $("meter-fill").style.width = `${pct}%`; });
  $("explanation").textContent = data.explanation;
  $("indicators").replaceChildren(...data.indicators.map((i) => {
    const li = document.createElement("li"); li.textContent = i.label; return li;
  }));
  $("indicators-block").hidden = data.indicators.length === 0;
  $("advice").textContent = data.advice;
  box.hidden = false;
  box.scrollIntoView({ behavior: "smooth", block: "start" });
}

// Android share: the service worker leaves the message in a local cache (see sw.js).
// It is read once, then deleted.
async function takeSharedMessage() {
  const params = new URLSearchParams(location.search);
  if (location.search) history.replaceState(null, "", location.pathname);
  // Apps installed before this change still share through the URL.
  const fromUrl = ["title", "text", "url"].map((name) => params.get(name)).filter(Boolean).join(" ");
  if (fromUrl || !("caches" in window)) return fromUrl;
  const cache = await caches.open("stopphi-share");
  const stored = await cache.match("/shared-message");
  await cache.delete("/shared-message");
  return stored && params.has("shared") ? stored.text() : "";
}

applyLang();
takeSharedMessage()
  .then((text) => { if (text) { $("text").value = text; check(); } })
  .catch(() => {}); // storage blocked: the message can still be pasted

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
