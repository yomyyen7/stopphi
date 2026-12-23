# Data

`messages.csv` holds the training messages. Columns:

| Column | Values | Notes |
|---|---|---|
| `text` | the message | Mask every phone number and name: `07XXXXXXXX`, `[NAME]` |
| `label` | `scam` or `safe` | |
| `lang` | `en` or `fr` | |
| `source` | `synthetic`, `team`, `plcc`, `public` | where the example comes from |

`synthetic` means the message was written or generated for the project; it must never be
presented as a message actually received. `team` means a real message supplied by the team
with consent. `plcc` and `public` identify published examples or public datasets. Always
keep the provenance honest. Synthetic messages may be used for training, but the unseen
evaluation set must contain real messages only. Aim for at least 100 scam and 100 safe
messages, in both English and French.

After editing the file, retrain the model from the `backend` folder:

```bash
python train.py
```

## Unseen evaluation messages

The official R4 evaluation must use messages that were actually received or published,
with consent and with names, phone numbers, account numbers, private links, codes and
other personal data removed. Do not write examples to fill this file. Collect 15 scam and
15 safe messages, approximately half in English, and record the provenance in `source`.
Keep them out of `messages.csv` until the evaluation has been shared with YEO.

Use `real_test_messages_template.csv` as the collection format. Once 30 real messages are
collected, copy the cleaned rows into `test_messages.csv` and remove the instruction lines.
