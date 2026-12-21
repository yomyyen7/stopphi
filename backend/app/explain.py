"""Plain-language explanation of a verdict.

If LLM_API_KEY is set, an LLM writes the explanation (any OpenAI-compatible
chat API: Groq, Gemini's OpenAI-compatible endpoint, etc.).
Otherwise a built-in template is used, so the app always works.
"""
import os

import httpx

from .indicators import Indicator

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.groq.com/openai/v1")
LLM_API_KEY = os.getenv("LLM_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "llama-3.1-8b-instant")

ADVICE = {
    "scam": {
        "en": "Don't click, don't reply and never share a code. Check your balance in your official mobile money app, then block and report the sender.",
        "fr": "Ne cliquez pas, ne répondez pas et ne partagez jamais de code. Vérifiez votre solde dans l'application officielle, puis bloquez et signalez l'expéditeur.",
    },
    "suspicious": {
        "en": "Be careful. Contact the company through its official channel before doing anything, and never share a code.",
        "fr": "Prudence. Contactez l'organisme par son canal officiel avant d'agir, et ne partagez jamais de code.",
    },
    "safe": {
        "en": "No strong scam signal found. Stay alert: never share a code or PIN, even with someone who says they work for your operator.",
        "fr": "Aucun signal fort d'arnaque. Restez vigilant : ne partagez jamais de code ou de PIN, même à quelqu'un qui dit travailler pour votre opérateur.",
    },
}

_TEMPLATE = {
    "scam": {"en": "This message looks like a scam.", "fr": "Ce message ressemble à une arnaque."},
    "suspicious": {"en": "This message has some warning signs.", "fr": "Ce message présente des signes inquiétants."},
    "safe": {"en": "This message looks safe.", "fr": "Ce message semble fiable."},
}


def template_explanation(verdict: str, indicators: list[Indicator], lang: str) -> str:
    head = _TEMPLATE[verdict][lang]
    if not indicators:
        return head
    n = len(indicators)
    tail = (f" We found {n} warning sign{'s' if n > 1 else ''} below." if lang == "en"
            else f" Nous avons repéré {n} indice{'s' if n > 1 else ''} ci-dessous.")
    return head + tail


def llm_explanation(text: str, verdict: str, indicators: list[Indicator], lang: str) -> str | None:
    if not LLM_API_KEY:
        return None
    language = "French" if lang == "fr" else "English"
    signs = ", ".join(i.label_en for i in indicators) or "none"
    prompt = (
        f"A scam detector classified this message as '{verdict}'. Red flags found: {signs}.\n"
        f"Message: \"\"\"{text[:1500]}\"\"\"\n\n"
        f"In {language}, explain to a non-technical person in 2 short sentences why this verdict makes sense. "
        "Be concrete, mention the tricks used if any. No markdown, no greeting."
    )
    try:
        r = httpx.post(
            f"{LLM_BASE_URL}/chat/completions",
            headers={"Authorization": f"Bearer {LLM_API_KEY}"},
            json={"model": LLM_MODEL, "messages": [{"role": "user", "content": prompt}], "temperature": 0.2, "max_tokens": 160},
            timeout=12,
        )
        r.raise_for_status()
        return r.json()["choices"][0]["message"]["content"].strip()
    except Exception:
        return None  # fall back to the template


def explain(text: str, verdict: str, indicators: list[Indicator], lang: str) -> tuple[str, str]:
    """Returns (explanation, source) where source is 'llm' or 'template'."""
    out = llm_explanation(text, verdict, indicators, lang)
    if out:
        return out, "llm"
    return template_explanation(verdict, indicators, lang), "template"
