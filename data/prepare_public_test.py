"""Build R4 from real public messages excluded from the training CSV."""

from __future__ import annotations

import csv
import re
import zipfile
from pathlib import Path

ARCHIVE = Path(r"C:\Users\HP\Downloads\sms+spam+collection.zip")
TRAIN = Path(__file__).with_name("messages.csv")
TEST = Path(__file__).with_name("test_messages.csv")
PHONE = re.compile(r"(?:\+?\d[\d .()/-]{7,}\d)")

with TRAIN.open(encoding="utf-8", newline="") as handle:
    trained = {row["text"].strip().lower() for row in csv.DictReader(handle)}

selected = {"scam": [], "safe": []}
with zipfile.ZipFile(ARCHIVE) as archive:
    lines = archive.read("SMSSpamCollection").decode("utf-8", errors="replace").splitlines()

for line in lines:
    label, separator, text = line.partition("\t")
    if not separator or label not in {"spam", "ham"}:
        continue
    text = " ".join(text.split())
    target = "scam" if label == "spam" else "safe"
    if PHONE.search(text) or text.lower() in trained:
        continue
    if len(selected[target]) < 15:
        selected[target].append({"text": text, "label": target, "lang": "en", "source": "public"})
    if all(len(rows) == 15 for rows in selected.values()):
        break

if not all(len(rows) == 15 for rows in selected.values()):
    raise SystemExit(f"Not enough unused public rows: { {key: len(value) for key, value in selected.items()} }")

with TEST.open("w", encoding="utf-8", newline="") as handle:
    writer = csv.DictWriter(handle, fieldnames=["text", "label", "lang", "source"])
    writer.writeheader()
    writer.writerows(selected["scam"] + selected["safe"])

print("Prepared 15 public scam and 15 public safe unseen messages.")
