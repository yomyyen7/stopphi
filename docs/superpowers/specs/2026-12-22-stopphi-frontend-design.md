# StopPhi : conception du frontend « La preuve »

Statut : à valider par Albert. Référence : cahier des charges v1.0.

## Intention
Donner à StopPhi le niveau d'un vrai produit pour le jury ForgeHacks et pour une personne peu technique
qui doute d'un message. L'utilisateur ne reçoit pas seulement un verdict : il voit, dans son propre
message, ce qui trahit l'arnaque.

## Révision du 22 décembre (demande d'Albert) : prioritaire sur la suite du document
- Vraie appli mobile : une seule colonne (480 px au plus), barre d'onglets à icônes en bas, aussi sur ordinateur.
- La feuille claire est abandonnée : le message est dans une carte sombre de la charte.
- Moins de texte, plus d'icônes. Chaque indice a son icône, la même dans le message et dans la liste
  (elle remplace les numéros). Le poids de l'OCR (5 Mo) s'affiche avant le premier téléchargement, que l'utilisateur accepte ou refuse. Le texte lu reste modifiable
  et n'est envoyé qu'après un appui sur Check.
- Couleurs complémentaires : fonds bleus et accent abricot `#ffb27d` pour les icônes et l'onglet actif.
  Le vert reste réservé à l'action et au bon réflexe ; rouge et jaune, aux verdicts.
- L'explication intégrée, qui répète le verdict, est masquée ; celle rédigée par l'IA est affichée.

## Objectifs
- Verdict, action à faire et preuves compris en quelques secondes, à 360 px comme sur ordinateur.
- Tâches A2 à A8 couvertes, en anglais (par défaut) et en français.
- Aucun message d'utilisateur dans une URL, un log ou un stockage serveur.

## Hors périmètre
Backend, contrat d'API, comptes, signalement automatique, application native, framework ou étape de build.

## Ce qui serait un échec
Un surlignage qui contredit l'API, une fonction simulée, un écran bloqué, un effet décoratif sans rôle.

## Approches
| | Principe | Contrepartie |
|---|---|---|
| **A. La preuve (choisie par Albert)** | Le message annoté est l'élément central | Règles d'indices recopiées côté frontend |
| B. Le conseiller | Conversation guidée | Plus lent, proche d'un chatbot |
| C. Le journal | Style clair éditorial | Contredit la charte sombre |

## Système visuel
- **Idée forte :** le message est une feuille claire, seul objet lumineux sur le fond nuit. La feuille où
  l'on colle est la même que celle qui revient annotée.
- **Couleurs :** charte 5.3 pour le fond, les surfaces, le vert et les verdicts. Ajout : feuille `#f4f6fa`,
  encre `#0b1220`. Le vert sert à l'action principale et au bon réflexe ; rouge et orange, au verdict.
- **Typographie :** police système (charte). Verdict 68 px mobile, 128 px ordinateur ; titre 34/56 ; texte 16 minimum.
- **Espacement :** multiples de 4 px. Zones tactiles d'au moins 44 px.
- **Formes :** aplats, filets de 1 px, pas de dégradé (hors logo), pas d'ombre, pas de cartes empilées.
- **Mouvement :** un seul moment, les surlignages qui apparaissent dans l'ordre (moins d'une seconde),
  supprimé avec `prefers-reduced-motion`.
- **Largeurs :** une colonne, puis deux à partir de 900 px.

## Écrans
Navigation Check / History / How it works : barre basse sur mobile, en-tête sur ordinateur, routes par hash.
1. **Check :** feuille de saisie, Paste, Use a screenshot, Check message, quatre exemples. « Clear » apparaît
   quand la feuille contient du texte.
2. **Résultat :** verdict et score ; première phrase du conseil en gros ; message annoté ; explication ;
   indices numérotés ; suite du conseil sous « Right reflex » ; Check another message. Le focus va au verdict.
3. **History :** désactivé par défaut. Après activation, dix dernières vérifications en `localStorage`,
   suppression à l'unité ou totale. État vide explicite.
4. **How it works :** les étapes réelles, la confidentialité (dont l'envoi du texte masqué à Adaption),
   les réflexes de sécurité. Aucun chiffre sans source.

En français, « FIABLE » devient « SEMBLE FIABLE », équivalent de « LOOKS SAFE ».

## Surlignage
- `js/highlight.js` recopie les motifs de `backend/app/indicators.py`.
- Seuls les indices **renvoyés par l'API** sont surlignés, à chaque occurrence, avec un numéro par indice.
- En cas de chevauchement, le passage le plus long gagne. Un indice sans passage trouvé reste listé sans numéro.
- Le texte est inséré avec `textContent`, jamais `innerHTML`.
- Un test compare les motifs aux motifs Python et échoue s'ils divergent.

## Partage WhatsApp sans fuite
Aujourd'hui : `GET /?text=…`, donc message dans les logs du serveur et dans le cache du service worker.
Cible : `share_target` en `POST /share` (multipart, texte et image) intercepté par le service worker, dépôt
temporaire local, redirection vers `/?shared=1`, lecture puis suppression immédiate. Le service worker ne met
en cache que les fichiers de l'appli, sans paramètres d'URL.

## Capture d'écran (OCR)
Tesseract.js 7.0.0, anglais + français, chargé depuis jsDelivr seulement au premier usage (environ 11 Mo
annoncés avant le téléchargement). L'image reste sur l'appareil. Progression réelle, annulation possible.
Le texte lu est analysé et reste modifiable. Si rien n'est lisible, l'appli propose de coller le texte.

## États
| État | Comportement |
|---|---|
| Texte vide | Message sous la feuille, focus dans le champ |
| Analyse | Bouton occupé, feuille figée, pas de faux pourcentage |
| Plus de 5 s | « Le serveur se réveille, cela peut prendre une minute » |
| Hors ligne | Message précis, texte conservé, bouton Réessayer |
| Erreur serveur ou délai de 90 s | Message distinct, texte conservé, bouton Réessayer |

## Architecture
```
frontend/
  index.html  styles.css  sw.js  manifest.webmanifest
  app.js              démarrage et navigation
  js/i18n.js          textes EN/FR
  js/api.js           appel API, délai, types d'erreur
  js/highlight.js     motifs et découpage du message
  js/check.js         saisie, exemples, états
  js/result.js        rendu du résultat
  js/ocr.js           Tesseract à la demande
  js/history.js       historique local
  tests/              tests `node --test`, sans dépendance
```
Modules ES natifs, sans build.

## Vérification
Pour chaque tâche : `pytest`, `node --test`, contrôle dans Chrome à 360, 768 et 1280 px, en EN et FR.
En fin de parcours : contrastes AA, clavier, puis Android réel sur la démo en ligne (par Albert).

## Livraison
Une branche `albert/...`, des commits en anglais et une PR vers `main` par tâche, relue par YEO.
Ordre : partage sans fuite ; design system et modules ; résultat ; exemples ; états ; OCR ;
How it works et History ; finitions. Si le temps manque avant le gel du 25 au soir, History saute d'abord.

## Dépend de l'équipe
- Droits d'écriture GitHub pour Albert (YEO).
- Textes d'exemple définitifs (Romuald) ; en attendant, messages vérifiés avec le modèle actuel.
- Lien de la démo en ligne pour les tests Android (YEO).

## Laissé au développeur
Noms des classes CSS, textes secondaires, icônes, détails d'animation.
