// Icons are drawn once in index.html (<symbol id="i-name">) and reused everywhere.
export function icon(name) {
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "icon");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(NS, "use");
  use.setAttribute("href", `#i-${name}`);
  svg.append(use);
  return svg;
}

export const VERDICT_ICONS = { scam: "close", suspicious: "alert", safe: "check" };

// One icon per clue key of the API.
export const CLUE_ICONS = {
  link: "link", short_link: "link", apk: "download", code_request: "key", prize: "gift", urgency: "clock",
  wrong_transfer: "undo", account_threat: "lock", money_amount: "money", phone_number: "phone",
};
