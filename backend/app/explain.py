"""Plain-language explanation of a verdict.

If LLM_API_KEY is set, an LLM writes the explanation. Any OpenAI-compatible
chat completions API works; the default is Adaption (api.prod.adaptionlabs.ai).
Otherwise a built-in template is used, so the app always works.
"""
import os
import re

import httpx

from .indicators import Indicator

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "https://api.prod.adaptionlabs.ai/api/v1").rstrip("/")
LLM_API_KEY = os.getenv("LLM_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "gemma-4-31b-it")
# Fast answers: no reasoning step (supported by Adaption). Set to "" to omit.
LLM_REASONING_EFFORT = os.getenv("LLM_REASONING_EFFORT", "none")


def llm_enabled() -> bool:
    return bool(LLM_API_KEY)


_EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
_PHONE = re.compile(r"\+?\d[\d\s.-]{6,}\d")


def redact(text: str) -> str:
    """Hide e-mails and phone numbers before the text leaves our server."""
    return _PHONE.sub("[NUMBER]", _EMAIL.sub("[EMAIL]", text))

# The app shows the first sentence in large type: it must be the action to take.
ADVICE = {
    "scam": {
        "en": "Don't click, don't reply and never share a code. Check your balance in your official mobile money app, then block and report the sender.",
        "fr": "Ne cliquez pas, ne répondez pas et ne partagez jamais de code. Vérifiez votre solde dans l'application officielle, puis bloquez et signalez l'expéditeur.",
    },
    "suspicious": {
        "en": "Don't reply: contact the company through its official channel first. Don't open any link and never share a code.",
        "fr": "Ne répondez pas : contactez d'abord l'organisme par son canal officiel. N'ouvrez aucun lien et ne partagez jamais de code.",
    },
    "safe": {
        "en": "Stay alert and never share a code or PIN. We found no strong scam signal, but be wary even of someone who says they work for your operator.",
        "fr": "Restez vigilant et ne partagez jamais de code ou de PIN. Nous n'avons trouvé aucun signal fort d'arnaque, mais méfiez-vous même de quelqu'un qui dit travailler pour votre opérateur.",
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
        f"Message: \"\"\"{redact(text)[:1500]}\"\"\"\n\n"
        f"In {language}, explain to a non-technical person in 2 short sentences why this verdict makes sense. "
        "Be concrete, mention the tricks used if any. No markdown, no greeting."
    )
    payload = {
        "model": LLM_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.2,
        "max_tokens": 200,
    }
    if LLM_REASONING_EFFORT:
        payload["reasoning_effort"] = LLM_REASONING_EFFORT
    try:
        r = httpx.post(
            f"{LLM_BASE_URL}/chat/completions",
            headers={"Authorization": f"Bearer {LLM_API_KEY}"},
            json=payload,
            timeout=15,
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
