# R4 — Collecting real unseen messages

## Message to send to family and friends

Bonjour ! Pour notre projet StopPhi, nous cherchons des exemples de vrais SMS ou
messages WhatsApp reçus :

- arnaques ou messages suspects ;
- messages normaux de banque, Mobile Money, livraison, rendez-vous ou opérateur.

Merci de ne jamais envoyer de vrai nom, numéro, code OTP/PIN, adresse, solde ou numéro de
compte. Avant l'envoi, remplacez-les par `[NAME]`, `07XXXXXXXX`, `[CODE]`, `[REFERENCE]`
ou `[DATE]`. Vous pouvez aussi envoyer une capture déjà masquée. Avec votre accord, le
message anonymisé servira uniquement à tester StopPhi et ne sera pas ajouté à son
entraînement avant la fin du test.

Répondez avec :

```text
text: ...
label: scam ou safe
lang: fr ou en
source: team
```

## R4 acceptance rules

- 15 real scams and 15 real safe messages;
- approximately half French and half English;
- include French and Mobile Money examples when available;
- never copy a message already in `messages.csv`;
- never use synthetic or rewritten examples;
- keep the raw message out of chat after it has been anonymised;
- preserve `test_messages.csv` unchanged until YEO has seen the score.

After collection, run `python data/check_data.py`, compare against `messages.csv`, then
run `python data/run_test.py` against the local API. Record the score and all errors in
`data/test_results.csv` before sharing the result with YEO.
