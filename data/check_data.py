"""Controle qualite de data/messages.csv.

Ce script verifie que le fichier de donnees d'entrainement respecte les regles
du projet StopPhi. Il n'installe rien : uniquement la bibliotheque standard.

Usage (depuis n'importe quel dossier) :

    python data/check_data.py

Le script ne modifie jamais le fichier : il lit et affiche seulement.
Code de sortie 0 si tout est bon, 1 s'il reste au moins un probleme bloquant.
"""

from __future__ import annotations

import csv
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

# ---------------------------------------------------------------------------
# Regles du projet (voir data/README.md)
# ---------------------------------------------------------------------------

COLONNES_ATTENDUES = ["text", "label", "lang", "source"]
LABELS_VALIDES = {"scam", "safe"}
LANGS_VALIDES = {"en", "fr"}
SOURCES_VALIDES = {"seed", "team", "plcc", "public"}

# Objectif a atteindre pour chaque categorie (label + langue).
OBJECTIF_PAR_CATEGORIE = 50

FICHIER = Path(__file__).resolve().parent / "messages.csv"

# Un numero de telephone = au moins 8 chiffres a la suite, eventuellement
# precedes d'un indicatif (+225) et espaces par des espaces, points ou tirets.
# Le masque attendu (07XXXXXXXX) ne contient que 2 chiffres : il ne declenche rien.
NUMERO = re.compile(r"(?:\+\d{1,3}[\s.\-]?)?(?:\d[\s.\-]?){8,}")

# Si le nombre de chiffres est suivi d'une monnaie, c'est un montant, pas un
# numero : "100 000 000 F" ou "231 257 725 F CFA" ne doivent pas alerter.
MONNAIE_APRES = re.compile(r"^\s*(?:FCFA|CFA|XOF|F\b|€|\$)")


def numeros_non_masques(texte: str) -> list[str]:
    """Renvoie les numeros de telephone encore visibles dans le message."""
    trouves = []
    for correspondance in NUMERO.finditer(texte):
        apres = texte[correspondance.end():]
        if MONNAIE_APRES.match(apres):
            continue  # c'est un montant, pas un numero
        trouves.append(correspondance.group(0).strip())
    return trouves


def normaliser(texte: str) -> str:
    """Forme normalisee pour reperer les doublons (casse et espaces)."""
    return re.sub(r"\s+", " ", texte.strip().lower())


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    print(f"Controle de {FICHIER}")
    print("=" * 60)

    if not FICHIER.exists():
        print(f"\nERREUR : le fichier est introuvable : {FICHIER}")
        return 1

    with FICHIER.open(encoding="utf-8", newline="") as fichier:
        lecteur = csv.DictReader(fichier)
        colonnes = lecteur.fieldnames or []
        lignes = list(lecteur)

    bloquants: list[str] = []
    avertissements: list[str] = []

    # 1. Colonnes -----------------------------------------------------------
    print("\n1. Colonnes")
    if colonnes == COLONNES_ATTENDUES:
        print(f"   OK : {','.join(colonnes)}")
    else:
        en_trop = [c for c in colonnes if c not in COLONNES_ATTENDUES]
        manquantes = [c for c in COLONNES_ATTENDUES if c not in colonnes]
        print(f"   PROBLEME : attendu {','.join(COLONNES_ATTENDUES)}")
        print(f"              trouve   {','.join(colonnes)}")
        if manquantes:
            bloquants.append(f"en-tete : colonne(s) manquante(s) : {', '.join(manquantes)}")
        if en_trop:
            bloquants.append(f"en-tete : colonne(s) en trop : {', '.join(en_trop)}")

    print(f"\n2. Lignes de messages lues : {len(lignes)}")

    # 2. Controle ligne par ligne -------------------------------------------
    compteur = Counter()
    textes: dict[str, list[int]] = defaultdict(list)

    for index, ligne in enumerate(lignes):
        numero_ligne = index + 2  # +1 pour l'en-tete, +1 car on compte a partir de 1
        texte = (ligne.get("text") or "").strip()
        label = (ligne.get("label") or "").strip()
        lang = (ligne.get("lang") or "").strip()
        source = (ligne.get("source") or "").strip()

        # Colonnes en trop sur cette ligne (le lecteur les range sous None).
        if None in ligne and ligne[None]:
            bloquants.append(
                f"ligne {numero_ligne} : valeur(s) en trop, hors colonnes : {ligne[None]}"
            )

        if not texte:
            bloquants.append(f"ligne {numero_ligne} : texte vide")

        if label not in LABELS_VALIDES:
            bloquants.append(
                f"ligne {numero_ligne} : label '{label}' invalide (scam ou safe)"
            )
        if lang not in LANGS_VALIDES:
            bloquants.append(f"ligne {numero_ligne} : lang '{lang}' invalide (en ou fr)")
        if source not in SOURCES_VALIDES:
            bloquants.append(
                f"ligne {numero_ligne} : source '{source}' invalide "
                f"({', '.join(sorted(SOURCES_VALIDES))})"
            )

        for numero in numeros_non_masques(texte):
            bloquants.append(
                f"ligne {numero_ligne} : numero non masque '{numero}' "
                f"(remplacer par 07XXXXXXXX)"
            )

        if texte:
            textes[normaliser(texte)].append(numero_ligne)
            if label in LABELS_VALIDES and lang in LANGS_VALIDES:
                compteur[(label, lang)] += 1

    # 3. Doublons ------------------------------------------------------------
    doublons = {t: ls for t, ls in textes.items() if len(ls) > 1}
    print("\n3. Doublons")
    if doublons:
        for texte, numeros_lignes in doublons.items():
            extrait = texte[:70] + ("..." if len(texte) > 70 else "")
            bloquants.append(
                f"doublon : lignes {', '.join(map(str, numeros_lignes))} "
                f"ont le meme texte : \"{extrait}\""
            )
        print(f"   {len(doublons)} texte(s) en double")
    else:
        print("   Aucun doublon")

    # 4. Repartition ---------------------------------------------------------
    print(f"\n4. Repartition (objectif : {OBJECTIF_PAR_CATEGORIE} par categorie)")
    print(f"   {'label':<6} {'lang':<5} {'actuel':>7} {'objectif':>9} {'manque':>7}")
    print(f"   {'-' * 6} {'-' * 5} {'-' * 7} {'-' * 9} {'-' * 7}")

    total = 0
    total_objectif = 0
    for label in ("scam", "safe"):
        for lang in ("en", "fr"):
            actuel = compteur[(label, lang)]
            manque = max(0, OBJECTIF_PAR_CATEGORIE - actuel)
            total += actuel
            total_objectif += OBJECTIF_PAR_CATEGORIE
            print(
                f"   {label:<6} {lang:<5} {actuel:>7} "
                f"{OBJECTIF_PAR_CATEGORIE:>9} {manque:>7}"
            )
    print(f"   {'-' * 6} {'-' * 5} {'-' * 7} {'-' * 9} {'-' * 7}")
    print(f"   {'TOTAL':<12} {total:>7} {total_objectif:>9} {total_objectif - total:>7}")

    # 5. Resume --------------------------------------------------------------
    print("\n5. Resultat")
    if bloquants:
        print(f"   {len(bloquants)} probleme(s) bloquant(s) a corriger :")
        for probleme in bloquants:
            print(f"     - {probleme}")
    else:
        print("   Aucun probleme bloquant")

    if avertissements:
        print(f"   {len(avertissements)} avertissement(s) :")
        for avertissement in avertissements:
            print(f"     - {avertissement}")

    return 1 if bloquants else 0


if __name__ == "__main__":
    sys.exit(main())
