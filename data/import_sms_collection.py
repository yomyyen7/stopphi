"""Import a small, anonymised slice of the public SMS Spam Collection."""

from __future__ import annotations

import csv
import io
import re
import zipfile
from pathlib import Path

ARCHIVE = Path(r"C:\Users\HP\Downloads\sms+spam+collection.zip")
CSV_PATH = Path(__file__).with_name("messages.csv")
PHONE = re.compile(r"(?:\+?\d[\d .()/-]{7,}\d)")
KNOWN_NAMES = {"John Doe": "[NAME]", "Abiola": "[NAME]", "Jeri Stewart": "[NAME]", "Mark": "[NAME]", "Xuhui": "[NAME]", "Tyrone": "[NAME]", "Rodds1": "[NAME]"}


def clean(text: str) -> str | None:
    text = " ".join(text.split())
    if not text or PHONE.search(text):
        return None
    for name, replacement in KNOWN_NAMES.items():
        text = re.sub(rf"\b{re.escape(name)}\b", replacement, text, flags=re.IGNORECASE)
    return text


with zipfile.ZipFile(ARCHIVE) as archive:
    raw = archive.read("SMSSpamCollection").decode("utf-8", errors="replace")

with CSV_PATH.open(encoding="utf-8", newline="") as handle:
    rows = list(csv.DictReader(handle))

existing = {row["text"].strip().lower() for row in rows}
needed = {"safe": 27, "scam": 30}
added = {"safe": 0, "scam": 0}

for line in raw.splitlines():
    label, separator, text = line.partition("\t")
    if not separator or label not in {"ham", "spam"}:
        continue
    target = "safe" if label == "ham" else "scam"
    text = clean(text)
    key = text.lower() if text else ""
    if not text or key in existing or added[target] >= needed[target]:
        continue
    rows.append({"text": text, "label": target, "lang": "en", "source": "public"})
    existing.add(key)
    added[target] += 1
    if all(added[label] == count for label, count in needed.items()):
        break

if added != needed:
    raise RuntimeError(f"Could not import requested rows: {added}")

with CSV_PATH.open("w", encoding="utf-8", newline="") as handle:
    writer = csv.DictWriter(handle, fieldnames=["text", "label", "lang", "source"])
    writer.writeheader()
    writer.writerows(rows)

print(f"Added {added['safe']} safe and {added['scam']} scam public English messages.")
