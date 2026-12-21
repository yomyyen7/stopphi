from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def analyze(text, lang="en"):
    r = client.post("/api/analyze", json={"text": text, "lang": lang})
    assert r.status_code == 200
    return r.json()


def test_health():
    assert client.get("/api/health").json() == {"status": "ok"}


def test_obvious_scam_en():
    out = analyze("Congratulations! You won $500 on your mobile money account. Claim your gift now: bit.ly/gift-xx")
    assert out["verdict"] == "scam"
    assert any(i["key"] == "short_link" for i in out["indicators"])


def test_obvious_scam_fr():
    out = analyze("Bonjour, je vous ai envoyé 25000 F par erreur, svp renvoyez-les moi au 0700000000 c'est urgent", lang="fr")
    assert out["verdict"] in ("scam", "suspicious")
    assert out["advice"].startswith(("Ne cliquez", "Prudence"))


def test_safe_message():
    out = analyze("Hi, are we still meeting at the library tomorrow at 10?")
    assert out["verdict"] == "safe"


def test_empty_text_rejected():
    assert client.post("/api/analyze", json={"text": ""}).status_code == 422
