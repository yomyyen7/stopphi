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
    screenshot: "Screenshot",
    screenshotHint: "Screenshots are read on your device. The first one downloads about 5 MB.",
    ocrLoading: "Getting the text reader ready…",
    ocrReading: "Reading the text in your screenshot…",
    readingProgress: "Reading the screenshot",
    cancel: "Cancel",
    error_image: "This image can’t be opened. Try a PNG or JPEG screenshot.",
    error_download: "The text reader could not be downloaded. Check your internet connection, or paste the message instead.",
    error_unreadable: "No readable text in this image. Try a sharper screenshot, or paste the message instead.",
    check: "Check message",
    checking: "Checking…",
    examples: "No message at hand? Try one of these",
    empty: "Paste or type a message first.",
    pasteBlocked: "Your browser blocked pasting. Press and hold in the box, then choose Paste.",
    retry: "Try again",
    waking: "The server is waking up. This can take up to a minute.",
    error_offline: "StopPhi can’t be reached. Check your internet connection, then try again.",
    error_timeout: "The server took too long to answer. Try again: it should be awake now.",
    error_server: "Something went wrong on our server. Your message is still here, try again in a moment.",
    verdict_scam: "Scam",
    verdict_suspicious: "Suspicious",
    verdict_safe: "Looks safe",
    scamRisk: "scam risk",
    messageLabel: "The message you checked",
    messageLabelScreenshot: "Text read from your screenshot",
    edit: "Edit the message",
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
    screenshot: "Capture",
    screenshotHint: "Les captures sont lues sur votre appareil. La première télécharge environ 5 Mo.",
    ocrLoading: "Préparation du lecteur de texte…",
    ocrReading: "Lecture du texte de votre capture…",
    readingProgress: "Lecture de la capture",
    cancel: "Annuler",
    error_image: "Cette image ne s’ouvre pas. Essayez une capture en PNG ou JPEG.",
    error_download: "Le lecteur de texte n’a pas pu être téléchargé. Vérifiez votre connexion internet, ou collez le message.",
    error_unreadable: "Aucun texte lisible dans cette image. Essayez une capture plus nette, ou collez le message.",
    check: "Vérifier le message",
    checking: "Vérification…",
    examples: "Pas de message sous la main ? Essayez",
    empty: "Collez ou écrivez d’abord un message.",
    pasteBlocked: "Votre navigateur a bloqué le collage. Appuyez longuement dans la zone, puis choisissez Coller.",
    retry: "Réessayer",
    waking: "Le serveur se réveille. Cela peut prendre une minute.",
    error_offline: "StopPhi est injoignable. Vérifiez votre connexion internet, puis réessayez.",
    error_timeout: "Le serveur a mis trop de temps à répondre. Réessayez : il devrait être réveillé.",
    error_server: "Un problème est survenu sur notre serveur. Votre message est toujours là, réessayez dans un instant.",
    verdict_scam: "Arnaque",
    verdict_suspicious: "Suspect",
    verdict_safe: "Semble fiable",
    scamRisk: "de risque",
    messageLabel: "Le message vérifié",
    messageLabelScreenshot: "Texte lu dans votre capture",
    edit: "Modifier le message",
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
