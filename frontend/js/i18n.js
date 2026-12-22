// Interface texts and language choice. Both languages must have the same keys (see tests/i18n.test.js).
export const TEXTS = {
  en: {
    skip: "Skip to content",
    switchLang: "Passer en français",
    title: "Is this message a scam?",
    subtitle: "Paste an SMS or WhatsApp message. You’ll see what gives it away, and what to do next.",
    label: "Message to check",
    placeholder: "Paste the message here…",
    paste: "Paste",
    clear: "Clear",
    check: "Check message",
    checking: "Checking…",
    examples: "No message at hand? Try one of these",
    empty: "Paste or type a message first.",
    pasteBlocked: "Your browser blocked pasting. Press and hold in the box, then choose Paste.",
    error: "Could not check the message. Please try again.",
    verdict_scam: "Scam",
    verdict_suspicious: "Suspicious",
    verdict_safe: "Looks safe",
    scamRisk: "scam risk",
    messageLabel: "The message you checked",
    cluesTitle: "What gives it away",
    cluesTitleSafe: "What we noticed",
    noClue: "No known trick stands out, but the wording resembles scams StopPhi has learned from.",
    noClueSafe: "None of the usual scam tricks.",
    reflex: "Right reflex",
    again: "Check another message",
    footer: "StopPhi does not store your messages. To explain a verdict, the text (with phone numbers and e‑mails hidden) is sent to our AI provider, Adaption. Built for ForgeHacks 2026.",
  },
  fr: {
    skip: "Aller au contenu",
    switchLang: "Switch to English",
    title: "Ce message est‑il une arnaque ?",
    subtitle: "Collez un SMS ou un message WhatsApp. Vous verrez ce qui le trahit et quoi faire ensuite.",
    label: "Message à vérifier",
    placeholder: "Collez le message ici…",
    paste: "Coller",
    clear: "Effacer",
    check: "Vérifier le message",
    checking: "Vérification…",
    examples: "Pas de message sous la main ? Essayez",
    empty: "Collez ou écrivez d’abord un message.",
    pasteBlocked: "Votre navigateur a bloqué le collage. Appuyez longuement dans la zone, puis choisissez Coller.",
    error: "Impossible de vérifier le message. Réessayez.",
    verdict_scam: "Arnaque",
    verdict_suspicious: "Suspect",
    verdict_safe: "Semble fiable",
    scamRisk: "de risque",
    messageLabel: "Le message vérifié",
    cluesTitle: "Ce qui le trahit",
    cluesTitleSafe: "Ce que nous avons remarqué",
    noClue: "Aucune ruse connue ne ressort, mais la formulation ressemble à des arnaques que StopPhi a apprises.",
    noClueSafe: "Aucune des ruses habituelles.",
    reflex: "Bon réflexe",
    again: "Vérifier un autre message",
    footer: "StopPhi n’enregistre pas vos messages. Pour expliquer un verdict, le texte (numéros et e‑mails masqués) est envoyé à notre fournisseur d’IA, Adaption. Créé pour ForgeHacks 2026.",
  },
};

const STORAGE_KEY = "stopphi-lang";
let lang = "en";
try { if (localStorage.getItem(STORAGE_KEY) === "fr") lang = "fr"; } catch { /* storage blocked: keep English */ }

export const getLang = () => lang;
export const t = (key) => TEXTS[lang][key];

export function setLang(next) {
  lang = next;
  try { localStorage.setItem(STORAGE_KEY, next); } catch { /* the choice just won't be remembered */ }
}

// Writes the current language into every element that carries a data-i18n attribute.
export function applyTexts() {
  document.documentElement.lang = lang;
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-placeholder]")) el.placeholder = t(el.dataset.i18nPlaceholder);
  for (const el of document.querySelectorAll("[data-i18n-aria]")) el.setAttribute("aria-label", t(el.dataset.i18nAria));
}
