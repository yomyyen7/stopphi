"""Scam classifier: TF-IDF (words + characters) + logistic regression.

Train with `python train.py` (reads ../data/messages.csv, writes model.joblib).
Labels: "scam" or "safe". The API maps the probability to 3 verdicts.
"""
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import FeatureUnion, Pipeline

ROOT = Path(__file__).resolve().parents[2]
DATA_PATH = ROOT / "data" / "messages.csv"
MODEL_PATH = Path(__file__).resolve().parents[1] / "model.joblib"

SCAM_THRESHOLD = 0.70  # >= this: "scam"
SUSPECT_THRESHOLD = 0.40  # >= this: "suspicious", else "safe"


def build_pipeline() -> Pipeline:
    features = FeatureUnion([
        ("words", TfidfVectorizer(lowercase=True, ngram_range=(1, 2), min_df=1, sublinear_tf=True)),
        ("chars", TfidfVectorizer(lowercase=True, analyzer="char_wb", ngram_range=(3, 5), min_df=1, sublinear_tf=True)),
    ])
    return Pipeline([
        ("features", features),
        ("clf", LogisticRegression(max_iter=2000, class_weight="balanced", C=4.0)),
    ])


def load_data(path: Path = DATA_PATH) -> pd.DataFrame:
    df = pd.read_csv(path)
    df = df.dropna(subset=["text", "label"])
    df["label"] = df["label"].str.strip().str.lower()
    return df[df["label"].isin(["scam", "safe"])]


def train(path: Path = DATA_PATH, out: Path = MODEL_PATH) -> Pipeline:
    df = load_data(path)
    pipe = build_pipeline()
    pipe.fit(df["text"], (df["label"] == "scam").astype(int))
    joblib.dump(pipe, out)
    return pipe


_model = None


def get_model() -> Pipeline:
    global _model
    if _model is None:
        _model = joblib.load(MODEL_PATH) if MODEL_PATH.exists() else train()
    return _model


def scam_probability(text: str) -> float:
    return float(get_model().predict_proba([text])[0][1])


def verdict_for(prob: float) -> str:
    if prob >= SCAM_THRESHOLD:
        return "scam"
    if prob >= SUSPECT_THRESHOLD:
        return "suspicious"
    return "safe"
