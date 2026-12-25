// Finds where the clues returned by the API are in the message. Pure logic, no page access.
// The API decides which clues exist; this file only locates them.

// Copied from backend/app/indicators.py. tests/highlight.test.js fails if the two differ.
export const PATTERNS = {
  link: String.raw`(https?://|www\.|\b[a-z0-9-]+\.(com|net|org|info|xyz|top|site|online|app|link|ly|me|ci|sn|cm|buzz|club|shop|live|click|vip|icu)\b)`,
  short_link: String.raw`\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|is\.gd|rb\.gy|shorturl\.at|goo\.gl|tiny\.cc)\b`,
  apk: String.raw`(\.apk\b|install(ez|er)? l'application|download the app|install the app|télécharge(z|r)? l'app)`,
  code_request: String.raw`(\bcode\b|\bpin\b|\botp\b|mot de passe|password|code secret|secret code|verification code|code de (validation|confirmation))`,
  prize: String.raw`(gagn(é|e|er|ant)|won\b|winner|prize|gift|cadeau|bonus|reward|récompense|lucky|félicitations|congratulations|promo)`,
  urgency: String.raw`(urgent|immédiatement|immediately|now\b|maintenant|dans les \d+|within \d+|expire|last chance|dernière chance|vite|asap|aujourd'hui seulement|today only)`,
  wrong_transfer: String.raw`(par erreur|by mistake|wrong(ly)? (sent|number)|envoy(é|e) par erreur|renvoy(er|ez)|send (it )?back|return the money|rembours)`,
  account_threat: String.raw`(bloqu|suspend|désactiv|deactivat|blocked|locked|closed|fermé)`,
  money_amount: String.raw`(\d[\d\s.,]*\s?(f\b|fcfa|cfa|xof|\$|usd|eur|€|naira|ksh|ghs)|\$\s?\d)`,
  phone_number: String.raw`(\+?\d[\d\s-]{7,}\d)`,
};

const LINKS = new Set(["link", "short_link", "apk"]);

// Same as _URL in backend/app/indicators.py: digits inside a web address are not a phone number.
const URL_RX = String.raw`(https?://|www\.)\S+|\b[a-z0-9-]+\.(com|net|org|info|xyz|top|site|online|app|link|ly|me|ci|sn|cm|buzz|club|shop|live|click|vip|icu)[/?]\S*`;
const inUrl = (text, index) => [...text.matchAll(new RegExp(URL_RX, "gi"))]
  .some((u) => index >= u.index && index < u.index + u[0].length);

// The patterns often stop in the middle of a word ("bloqu", "$5"): widen to what a reader sees.
function widen(text, start, end, key) {
  const before = text.slice(0, start);
  const after = text.slice(end);
  if (LINKS.has(key)) {
    start -= before.match(/[\w./@%-]*$/)[0].length;
    end += after.match(/^\S*/)[0].length;
    end -= text.slice(start, end).match(/[.,;:!?)\]}'"»”’]*$/)[0].length;
  } else {
    if (/^[\p{L}\p{N}]/u.test(text.slice(start))) start -= before.match(/[\p{L}\p{N}]*$/u)[0].length;
    if (/[\p{L}\p{N}]$/u.test(text.slice(0, end))) end += after.match(/^(?:[\p{L}\p{N}]|[.,](?=\d))*/u)[0].length;
  }
  return { start, end, keys: [key] };
}

function findPassages(text, keys) {
  return keys.filter((key) => key in PATTERNS).flatMap((key) =>
    [...text.matchAll(new RegExp(PATTERNS[key], "gi"))]
      .filter((m) => key !== "phone_number" || !inUrl(text, m.index))
      .map((m) => widen(text, m.index, m.index + m[0].length, key)));
}

// Where passages overlap, the longest one is kept. A clue left without any passage of its own
// is attached to the passage that covers it.
function resolveOverlaps(passages) {
  const kept = [];
  const covered = [];
  for (const p of [...passages].sort((a, b) => (b.end - b.start) - (a.end - a.start))) {
    const winner = kept.find((k) => p.start < k.end && k.start < p.end);
    if (winner) covered.push({ key: p.keys[0], winner });
    else kept.push(p);
  }
  for (const { key, winner } of covered) {
    if (!kept.some((k) => k.keys.includes(key))) winner.keys.push(key);
  }
  return kept.sort((a, b) => a.start - b.start);
}

// Cuts the message into plain and marked segments. Each clue has one number, in reading order.
// `order` lists the numbered clues; a clue whose passage cannot be found is absent from it.
export function annotate(text, keys) {
  const segments = [];
  const order = [];
  let position = 0;
  for (const { start, end, keys: found } of resolveOverlaps(findPassages(text, keys))) {
    if (start > position) segments.push({ text: text.slice(position, start), numbers: [] });
    for (const key of found) if (!order.includes(key)) order.push(key);
    segments.push({ text: text.slice(start, end), numbers: found.map((key) => order.indexOf(key) + 1) });
    position = end;
  }
  if (position < text.length) segments.push({ text: text.slice(position), numbers: [] });
  return { segments, order };
}
