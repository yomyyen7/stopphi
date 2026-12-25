from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def analyze(text, lang="en"):
    r = client.post("/api/analyze", json={"text": text, "lang": lang})
    assert r.status_code == 200
    return r.json()


def test_health():
    assert client.get("/api/health").json()["status"] == "ok"


def test_obvious_scam_en():
    out = analyze("Congratulations! You won $500 on your mobile money account. Claim your gift now: bit.ly/gift-xx")
    assert out["verdict"] == "scam"
    assert any(i["key"] == "short_link" for i in out["indicators"])


def test_obvious_scam_fr():
    out = analyze("Bonjour, je vous ai envoyé 25000 F par erreur, svp renvoyez-les moi au 0700000000 c'est urgent", lang="fr")
    assert out["verdict"] in ("scam", "suspicious")
    assert out["advice"].startswith(("Ne cliquez", "Ne répondez pas"))


def test_safe_message():
    out = analyze("Hi, are we still meeting at the library tomorrow at 10?")
    assert out["verdict"] == "safe"


def test_advice_starts_with_the_action():
    from app.explain import ADVICE

    starts = {
        "scam": {"en": "Don't click", "fr": "Ne cliquez pas"},
        "suspicious": {"en": "Don't reply", "fr": "Ne répondez pas"},
        "safe": {"en": "Stay alert and never share", "fr": "Restez vigilant et ne partagez jamais"},
    }
    for verdict, texts in ADVICE.items():
        for lang, text in texts.items():
            assert text.startswith(starts[verdict][lang])


def test_empty_text_rejected():
    assert client.post("/api/analyze", json={"text": ""}).status_code == 422


class _FakeResponse:
    def __init__(self, payload):
        self._payload = payload

    def raise_for_status(self):
        pass

    def json(self):
        return self._payload


def test_llm_explanation_used_when_key_set(monkeypatch):
    from app import explain

    sent = {}

    def fake_post(url, headers, json, timeout):
        sent.update(url=url, json=json)
        return _FakeResponse({"choices": [{"message": {"content": "It asks for your code."}}]})

    monkeypatch.setattr(explain, "LLM_API_KEY", "test-key")
    monkeypatch.setattr(explain.httpx, "post", fake_post)
    out = analyze("Send me the code you just received to unlock your account")
    assert out["explanation_source"] == "llm"
    assert out["explanation"] == "It asks for your code."
    assert sent["url"].endswith("/chat/completions")
    assert sent["json"]["reasoning_effort"] == "none"


def test_llm_failure_falls_back_to_template(monkeypatch):
    from app import explain

    def failing_post(*args, **kwargs):
        raise RuntimeError("network down")

    monkeypatch.setattr(explain, "LLM_API_KEY", "test-key")
    monkeypatch.setattr(explain.httpx, "post", failing_post)
    out = analyze("Hi, are we still meeting tomorrow?")
    assert out["explanation_source"] == "template"


def test_phone_numbers_and_emails_are_hidden_before_llm(monkeypatch):
    from app import explain

    sent = {}

    def fake_post(url, headers, json, timeout):
        sent["prompt"] = json["messages"][0]["content"]
        return _FakeResponse({"choices": [{"message": {"content": "ok"}}]})

    monkeypatch.setattr(explain, "LLM_API_KEY", "test-key")
    monkeypatch.setattr(explain.httpx, "post", fake_post)
    analyze("Send the money back to +225 07 12 34 56 78 or write to scammer@mail.com")
    assert "07 12 34 56 78" not in sent["prompt"]
    assert "scammer@mail.com" not in sent["prompt"]
    assert "[NUMBER]" in sent["prompt"] and "[EMAIL]" in sent["prompt"]


def test_digits_inside_a_link_are_not_a_phone_number():
    from app.indicators import find_indicators
    keys = {i.key for i in find_indicators(
        "Je pensais que c'était faux mais j'ai reçu 30.000 F, essaie voir "
        "https://shuob.buzz/DDaicVFTYb/ci-fr?1225909401426575864&s=wa&t=1798210182&"
    )}
    assert "phone_number" not in keys
    assert "link" in keys and "money_amount" in keys
    assert "phone_number" in {i.key for i in find_indicators("Appelez vite le 07 07 12 34 56")}
    assert "link" in {i.key for i in find_indicators("Réclamez sur shuob.buzz")}
    for link in ("shuob.buzz/1225909401426575864", "shuob.buzz?1225909401426575864"):
        assert "phone_number" not in {i.key for i in find_indicators(f"Va sur {link}")}
