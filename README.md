# StopPhi

**Stop scams before you send.** StopPhi is an AI scam detector for SMS, WhatsApp and mobile money messages.
Paste or share a suspicious message: StopPhi tells you in seconds if it is a **scam**, **suspicious** or **safe**,
explains why in plain language (English or French) and gives you the right reflex.

No account, no sign-up: open the app and check a message in seconds.

- **Try the app:** https://stopphi.onrender.com (free server: the first visit can take about 50 seconds to wake up)
- **Try our own fine-tuned model:** https://stopphip.adaptionlabs.app

Built for [ForgeHacks December 2026](https://forgehacks-december-2026.devpost.com/) (AI + Cybersecurity track).

## How it works

1. **PWA front-end** (`frontend/`): installable web app, works on any phone. On Android, a WhatsApp message can be shared straight to StopPhi.
2. **Classifier** (`backend/app/model.py`): TF-IDF on words and characters + logistic regression, trained on our own dataset of scam and safe messages in English and French (`data/messages.csv`).
3. **Red-flag detector** (`backend/app/indicators.py`): finds the tricks scammers use (shortened links, code requests, fake prizes, urgency, "sent by mistake"…).
4. **Explanation** (`backend/app/explain.py`): an LLM served by [Adaption](https://adaptionlabs.ai) explains the verdict in plain language. Without an API key, or if the API fails, a built-in template is used, so the app always works.

## Run it locally

```bash
cd backend
pip install -r requirements.txt
python train.py                 # trains the model from data/messages.csv
uvicorn app.main:app --reload   # then open http://127.0.0.1:8000
```

Optional, for LLM explanations: copy `backend/.env.example` to `backend/.env` and paste your Adaption API key. `GET /api/health` returns `"llm": true` when the key is set.

Run the tests: `cd backend && pytest`

## Deploy (Render, free plan)

1. On [render.com](https://render.com), choose **New > Blueprint** and select this repository: `render.yaml` sets everything up.
2. When asked, paste your Adaption API key as `LLM_API_KEY` (it stays in Render, never in Git).
3. Open the service URL: the PWA and the API are served from the same address.

The free plan sleeps after 15 minutes without traffic; the first visit then takes about a minute.

## API

`POST /api/analyze` with `{"text": "...", "lang": "en" | "fr"}` returns:

```json
{
  "verdict": "scam",
  "score": 0.87,
  "indicators": [{"key": "short_link", "label": "Shortened or hidden link"}],
  "explanation": "...",
  "explanation_source": "llm",
  "advice": "Don't click, don't reply and never share a code..."
}
```

## Our own model, trained with Adaption

We also trained our own model for this task with [Adaption](https://adaptionlabs.ai):

1. **Adaptive Data** rewrote the explanations of our 205 training pairs: the dataset went from grade B (9/10) to grade A (10/10), and from 32 to 263 distinct explanations.
2. **Visualize Data** showed that automatic expansion had made the data 96% scams. We removed the off-topic rows and rebalanced it to 60% scams / 40% safe before training.
3. **AutoScientist** fine-tuned **Qwen3.5-4B** with LoRA (SFT) on the balanced data, plus 750 general-purpose rows to keep the model's general abilities.

The fine-tuned model, `adaption_stopphi_scam_detection`, answers in the same JSON format as our app
(verdict, short explanation, one action). You can try it in the demo page linked above.
The main app does not call it yet: Adaption serves fine-tuned models through its interface builder,
not through the API our back end uses, so the app still uses Gemma 4 31B on Adaption for explanations.
Serving the fine-tuned model from the app is our next step.

## Team

- **YEO**: AI & back-end
- **Albert**: front-end (PWA)
- **Romuald**: data, testing & presentation

## Evaluation

The training dataset contains 205 anonymised messages: 105 scams and 100 safe messages,
in English and French. On 34 unseen public SMS, StopPhi classified 21 correctly (**61.8%**).
The test contained 17 scams and 17 safe messages. Of the 17 scams, 9 were classified as scam, 6 as
suspicious and 2 as safe; 5 safe messages were classified as suspicious. These results are kept in `data/test_results.csv`.

The test is still mainly English and is not yet a representative test on French messages
or on Mobile Money scams. The public English
messages come from the SMS Spam Collection v.1 by Tiago Almeida and José María Gómez
Hidalgo (UCI Machine Learning Repository, DOI [10.24432/C5CC84](https://doi.org/10.24432/C5CC84)),
licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Synthetic messages
are marked `synthetic` in the dataset and are never presented as messages actually received.

Demo link: https://stopphi.onrender.com

## Privacy

StopPhi needs no account and does not store the messages it analyses. The history of past checks stays on
the user's phone and can be deleted at any time. The verdict is computed on our own server.
To write the explanation, the message text is sent to our LLM provider (Adaption), after phone numbers
and e-mail addresses are replaced with `[NUMBER]` and `[EMAIL]`. Without an API key, nothing leaves the server.
