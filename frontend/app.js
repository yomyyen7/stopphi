// StopPhi PWA front-end.
// API_URL: empty when the PWA is served by the FastAPI server (same origin).
const API_URL = "";

const I18N = {
  en: {
    title: "Is this message a scam?",
    subtitle: "Paste a suspicious SMS or WhatsApp message. StopPhi checks it in seconds.",
    placeholder: "Paste the message here…",
    paste: "Paste",
    check: "Check message",
    checking: "Checking…",
    reflex: "Right reflex:",
    footer: "StopPhi does not store your messages. To explain a verdict, the text (with phone numbers and e-mails hidden) is sent to our AI provider, Adaption. Built for ForgeHacks 2026.",
    verdict: { scam: "SCAM", suspicious: "SUSPICIOUS", safe: "LOOKS SAFE" },
    error: "Could not check the message. Please try again.",
  },
  fr: {
    title: "Ce message est-il une arnaque ?",
    subtitle: "Collez un SMS ou un message WhatsApp suspect. StopPhi le vérifie en quelques secondes.",
    placeholder: "Collez le message ici…",
    paste: "Coller",
    check: "Vérifier le message",
    checking: "Vérification…",
    reflex: "Bon réflexe :",
    footer: "StopPhi n'enregistre pas vos messages. Pour expliquer un verdict, le texte (numéros et e-mails masqués) est envoyé à notre fournisseur d'IA, Adaption. Créé pour ForgeHacks 2026.",
    verdict: { scam: "ARNAQUE", suspicious: "SUSPECT", safe: "FIABLE" },
    error: "Impossible de vérifier le message. Réessayez.",
  },
};

let lang = (() => {
  try { return localStorage.getItem("stopphi-lang") || "en"; } catch { return "en"; }
})();

const $ = (id) => document.getElementById(id);

function applyLang() {
  const t = I18N[lang];
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t[el.dataset.i18n]; });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t[el.dataset.i18nPlaceholder]; });
  $("lang").textContent = lang === "en" ? "FR" : "EN";
}

$("lang").addEventListener("click", () => {
  lang = lang === "en" ? "fr" : "en";
  try { localStorage.setItem("stopphi-lang", lang); } catch {}
  applyLang();
  if (!$("result").hidden && $("text").value.trim()) check();
});

$("paste").addEventListener("click", async () => {
  try { $("text").value = await navigator.clipboard.readText(); } catch { $("text").focus(); }
});

$("form").addEventListener("submit", (e) => { e.preventDefault(); check(); });

async function check() {
  const text = $("text").value.trim();
  if (!text) return;
  const t = I18N[lang];
  const btn = $("submit");
  btn.disabled = true; btn.textContent = t.checking; $("error").hidden = true;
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
    btn.disabled = false; btn.textContent = t.check;
  }
}

function show(data) {
  const t = I18N[lang];
  const box = $("result");
  box.className = `result ${data.verdict}`;
  $("verdict-label").textContent = t.verdict[data.verdict];
  $("score").textContent = `${Math.round(data.score * 100)}%`;
  $("explanation").textContent = data.explanation;
  $("indicators").replaceChildren(...data.indicators.map((i) => {
    const li = document.createElement("li"); li.textContent = i.label; return li;
  }));
  $("advice").textContent = data.advice;
  box.hidden = false;
  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Web Share Target: a message shared to StopPhi from WhatsApp arrives as ?text=… (Android).
const shared = new URLSearchParams(location.search);
const sharedText = [shared.get("title"), shared.get("text"), shared.get("url")].filter(Boolean).join(" ");
applyLang();
if (sharedText) { $("text").value = sharedText; check(); }

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
