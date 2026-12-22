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
