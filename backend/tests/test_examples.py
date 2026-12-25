"""The home screen examples must keep their verdicts when the training data changes."""
import re
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import explain, model
from app.main import app

EXAMPLES_JS = Path(__file__).resolve().parents[2] / "frontend" / "js" / "examples.js"
EXPECTED = ["scam", "scam", "suspicious", "safe"]  # same order in both languages


def load_examples():
    english, french = EXAMPLES_JS.read_text(encoding="utf-8").split("  fr: [")
    return {lang: re.findall(r'text: "([^"]+)"', part) for lang, part in (("en", english), ("fr", french))}


EXAMPLES = load_examples()


@pytest.fixture(scope="module")
def fresh_model(tmp_path_factory):
    # A saved model.joblib may be older than messages.csv, so train on the current data.
    return model.train(out=tmp_path_factory.mktemp("model") / "model.joblib")


def test_there_are_four_examples_per_language():
    assert {lang: len(texts) for lang, texts in EXAMPLES.items()} == {"en": 4, "fr": 4}


@pytest.mark.parametrize(
    ("lang", "text", "expected"),
    [(lang, text, verdict) for lang, texts in EXAMPLES.items() for text, verdict in zip(texts, EXPECTED)],
)
def test_example_verdict(fresh_model, monkeypatch, lang, text, expected):
    monkeypatch.setattr(model, "_model", fresh_model)
    monkeypatch.setattr(explain, "LLM_API_KEY", "")  # no network call
    out = TestClient(app).post("/api/analyze", json={"text": text, "lang": lang}).json()
    assert out["verdict"] == expected, f"{text} -> {out['score']}"
