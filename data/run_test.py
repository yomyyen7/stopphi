"""Evaluate the unseen test set against a running StopPhi API."""

from __future__ import annotations

import csv
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TEST_FILE = Path(__file__).with_name("test_messages.csv")
RESULT_FILE = Path(__file__).with_name("test_results.csv")
URL = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8000/api/analyze"

with TEST_FILE.open(encoding="utf-8", newline="") as handle:
    tests = list(csv.DictReader(handle))

if any(row.get("source") == "synthetic" for row in tests):
    raise SystemExit("R4 requires real unseen messages; synthetic test rows are not allowed.")

results = []
for index, row in enumerate(tests, start=1):
    payload = json.dumps({"text": row["text"], "lang": row["lang"]}).encode("utf-8")
    request = urllib.request.Request(
        URL, data=payload, headers={"Content-Type": "application/json"}, method="POST"
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            output = json.loads(response.read().decode("utf-8"))
        verdict = output.get("verdict", "")
        correct = verdict == row["label"]
        error_type = "" if correct else (
            "scam_classified_safe" if row["label"] == "scam" and verdict == "safe"
            else "safe_classified_scam" if row["label"] == "safe" and verdict == "scam"
            else "suspicious_or_other"
        )
        results.append({**row, "verdict": verdict, "score": output.get("score", ""), "correct": correct, "error_type": error_type})
    except (urllib.error.URLError, TimeoutError) as exc:
        raise SystemExit(f"API unavailable for test {index}: {exc}") from exc

with RESULT_FILE.open("w", encoding="utf-8", newline="") as handle:
    fields = ["text", "label", "lang", "source", "verdict", "score", "correct", "error_type"]
    writer = csv.DictWriter(handle, fieldnames=fields)
    writer.writeheader()
    writer.writerows(results)

correct_count = sum(row["correct"] for row in results)
print(f"Score: {correct_count}/{len(results)} ({correct_count / len(results):.1%})")
print(f"Results saved to {RESULT_FILE}")
for row in results:
    if not row["correct"]:
        print(f"- {row['label']} classified as {row['verdict']}: {row['text']}")
