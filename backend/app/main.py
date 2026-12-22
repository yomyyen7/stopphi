"""StopPhi API. Run: uvicorn app.main:app --reload (from the backend folder)."""
from pathlib import Path

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")  # local dev only; must run before the other imports read os.environ

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from .explain import ADVICE, explain, llm_enabled
from .indicators import find_indicators
from .model import scam_probability, verdict_for

app = FastAPI(title="StopPhi API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])


class AnalyzeIn(BaseModel):
    text: str = Field(..., min_length=1, max_length=5000)
    lang: str = Field("en", pattern="^(en|fr)$")


class IndicatorOut(BaseModel):
    key: str
    label: str


class AnalyzeOut(BaseModel):
    verdict: str  # "scam" | "suspicious" | "safe"
    score: float  # probability of scam, 0..1
    indicators: list[IndicatorOut]
    explanation: str
    explanation_source: str  # "llm" | "template"
    advice: str


@app.get("/api/health")
def health():
    # Says whether LLM explanations are configured, never the key itself.
    return {"status": "ok", "llm": llm_enabled()}


@app.post("/api/analyze", response_model=AnalyzeOut)
def analyze(body: AnalyzeIn):
    text = body.text.strip()
    prob = scam_probability(text)
    indicators = find_indicators(text)
    # Several strong red flags push an uncertain message up one level.
    strong = {"code_request", "apk", "short_link", "wrong_transfer"}
    if prob < 0.70 and len(strong & {i.key for i in indicators}) >= 2:
        prob = max(prob, 0.70)
    verdict = verdict_for(prob)
    explanation, source = explain(text, verdict, indicators, body.lang)
    return AnalyzeOut(
        verdict=verdict,
        score=round(prob, 3),
        indicators=[IndicatorOut(key=i.key, label=i.label(body.lang)) for i in indicators],
        explanation=explanation,
        explanation_source=source,
        advice=ADVICE[verdict][body.lang],
    )


# Serve the PWA from the same server (one URL for the demo).
FRONTEND = Path(__file__).resolve().parents[2] / "frontend"
if FRONTEND.exists():
    app.mount("/", StaticFiles(directory=FRONTEND, html=True), name="frontend")
