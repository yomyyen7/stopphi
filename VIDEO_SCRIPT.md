# StopPhi — 3-minute demo video script

## 0:00–0:20 — The problem

**On screen:** A fictional scam message on a phone, with all personal data hidden.

**Voice:**
"This message looks like good news. It is not. Scam messages use prizes, urgency and
fake account alerts to make people click, reply or send money before they have time to
think."

## 0:20–0:40 — Meet StopPhi

**On screen:** StopPhi home screen and logo.

**Voice:**
"Meet StopPhi: a simple tool that helps people check a suspicious SMS or WhatsApp message
before they act. It works in English and French and can be installed as a progressive web
app."

## 0:40–1:20 — Live analysis

**On screen:** Paste a scam example, submit it, show the verdict, score and indicators.

**Voice:**
"I paste the message into StopPhi. It returns a verdict — scam, suspicious or safe —
along with a score, the red flags it found and practical advice. Here, the detector finds
urgency, a prize promise and a shortened link."

## 1:20–1:45 — A normal message

**On screen:** Analyse a normal delivery or appointment notification.

**Voice:**
"StopPhi also needs to recognise normal messages. A delivery confirmation or a real
appointment reminder should not automatically be treated as a scam."

## 1:45–2:10 — How it works

**On screen:** A simple diagram: PWA → FastAPI → classifier + red flags → explanation.

**Voice:**
"Under the hood, StopPhi uses a FastAPI backend and a TF-IDF plus logistic regression
classifier trained on 205 anonymised messages in English and French. A rule-based detector
finds common red flags. Explanations can be generated through Adaption, with a built-in
fallback when the service is unavailable."

## 2:10–2:30 — Privacy and limitations

**On screen:** Privacy note and the evaluation result.

**Voice:**
"We never present synthetic messages as real messages. Phone numbers, names and private
data are removed from the dataset. On 34 unseen public messages (31 English SMS + 3
French Mobile Money cases), the current model scored 21 out of 34, or 61.8 percent.
This evaluation includes initial French Mobile Money cases and needs broader coverage."

## 2:30–2:50 — Installation and languages

**On screen:** Install the PWA, switch between English and French.

**Voice:**
"No app store is required. StopPhi opens from a link, works on a phone or a computer, and
supports English and French."

## 2:50–3:00 — Closing

**On screen:** Logo, team names and slogan.

**Voice:**
"StopPhi. Stop scams before you send."

## Recording checklist

- Replace the fictional demo text with an anonymised example from the approved dataset.
- Add the real deployed URL when YEO provides it.
- Record in English and keep the final video under three minutes.
- Hide all notifications, names, phone numbers and private browser tabs.
- Verify the public video link in a private browser window.
