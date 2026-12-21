# Data

`messages.csv` holds the training messages. Columns:

| Column | Values | Notes |
|---|---|---|
| `text` | the message | Mask every phone number and name: `07XXXXXXXX`, `[NAME]` |
| `label` | `scam` or `safe` | |
| `lang` | `en` or `fr` | |
| `source` | `seed`, `team`, `plcc`, `public` | where the example comes from |

The `seed` rows are a small starter set written by the team so the app works from day one.
Replace and extend them with real examples (`team`), examples published by the PLCC (`plcc`)
and public SMS datasets (`public`). Aim for at least 100 scam and 100 safe messages,
in both English and French.

After editing the file, retrain the model from the `backend` folder:

```bash
python train.py
```
