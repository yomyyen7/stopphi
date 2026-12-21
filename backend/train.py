"""Train the scam classifier and print a quick evaluation.

Usage (from the backend folder):  python train.py
"""
from sklearn.metrics import classification_report
from sklearn.model_selection import cross_val_predict

from app.model import DATA_PATH, MODEL_PATH, build_pipeline, load_data, train

df = load_data()
y = (df["label"] == "scam").astype(int)
print(f"{len(df)} messages ({y.sum()} scam, {len(df) - y.sum()} safe) from {DATA_PATH}")

if len(df) >= 20:
    preds = cross_val_predict(build_pipeline(), df["text"], y, cv=5)
    print(classification_report(y, preds, target_names=["safe", "scam"]))

train()
print(f"Model saved to {MODEL_PATH}")
