"""Rule-based red flags found in a message.

These rules do not decide the verdict on their own: they explain it.
The verdict comes from the trained model (see model.py).
"""
import re
from dataclasses import dataclass


@dataclass
class Indicator:
    key: str
    label_en: str
    label_fr: str

    def label(self, lang: str) -> str:
        return self.label_fr if lang == "fr" else self.label_en


INDICATORS = {
    "link": Indicator("link", "Contains a link", "Contient un lien"),
    "short_link": Indicator("short_link", "Shortened or hidden link", "Lien raccourci ou masqué"),
    "apk": Indicator("apk", "Asks you to install an app (APK)", "Demande d'installer une application (APK)"),
    "code_request": Indicator("code_request", "Asks for a code, PIN or password", "Demande un code, un PIN ou un mot de passe"),
    "prize": Indicator("prize", "Promises a prize, gift or bonus", "Promet un gain, un cadeau ou un bonus"),
    "urgency": Indicator("urgency", "Creates urgency or pressure", "Crée de l'urgence ou de la pression"),
    "wrong_transfer": Indicator("wrong_transfer", "Claims money was sent to you by mistake", "Prétend qu'on vous a envoyé de l'argent par erreur"),
    "account_threat": Indicator("account_threat", "Threatens to block your account", "Menace de bloquer votre compte"),
    "money_amount": Indicator("money_amount", "Mentions an amount of money", "Mentionne une somme d'argent"),
    "phone_number": Indicator("phone_number", "Asks you to call or reply to a number", "Demande d'appeler ou de répondre à un numéro"),
}

_PATTERNS = {
    "link": r"(https?://|www\.|\b[a-z0-9-]+\.(com|net|org|info|xyz|top|site|online|app|link|ly|me|ci|sn|cm|buzz|club|shop|live|click|vip|icu)\b)",
    "short_link": r"\b(bit\.ly|tinyurl\.com|t\.co|cutt\.ly|is\.gd|rb\.gy|shorturl\.at|goo\.gl|tiny\.cc)\b",
    "apk": r"(\.apk\b|install(ez|er)? l'application|download the app|install the app|télécharge(z|r)? l'app)",
    "code_request": r"(\bcode\b|\bpin\b|\botp\b|mot de passe|password|code secret|secret code|verification code|code de (validation|confirmation))",
    "prize": r"(gagn(é|e|er|ant)|won\b|winner|prize|gift|cadeau|bonus|reward|récompense|lucky|félicitations|congratulations|promo)",
    "urgency": r"(urgent|immédiatement|immediately|now\b|maintenant|dans les \d+|within \d+|expire|last chance|dernière chance|vite|asap|aujourd'hui seulement|today only)",
    "wrong_transfer": r"(par erreur|by mistake|wrong(ly)? (sent|number)|envoy(é|e) par erreur|renvoy(er|ez)|send (it )?back|return the money|rembours)",
    "account_threat": r"(bloqu|suspend|désactiv|deactivat|blocked|locked|closed|fermé)",
    "money_amount": r"(\d[\d\s.,]*\s?(f\b|fcfa|cfa|xof|\$|usd|eur|€|naira|ksh|ghs)|\$\s?\d)",
    "phone_number": r"(\+?\d[\d\s-]{7,}\d)",
}

_COMPILED = {k: re.compile(v, re.IGNORECASE) for k, v in _PATTERNS.items()}


# Digits inside a web address (tracking ids, timestamps) are not phone numbers.
_URL = re.compile(r"(https?://|www\.)\S+|\b[a-z0-9-]+\.(com|net|org|info|xyz|top|site|online|app|link|ly|me|ci|sn|cm|buzz|club|shop|live|click|vip|icu)[/?]\S*", re.IGNORECASE)


def find_indicators(text: str) -> list[Indicator]:
    text = text or ""
    without_urls = _URL.sub(" ", text)
    found = [
        INDICATORS[k]
        for k, rx in _COMPILED.items()
        if rx.search(without_urls if k == "phone_number" else text)
    ]
    # A shortened link is a stronger signal than a plain link: keep only one of them.
    keys = {i.key for i in found}
    if "short_link" in keys:
        found = [i for i in found if i.key != "link"]
    return found
