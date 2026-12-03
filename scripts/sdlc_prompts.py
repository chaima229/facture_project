#!/usr/bin/env python3
"""Génère un prompt par ticket restant et tient le portail de validation du cycle SDLC.

    python scripts/sdlc_prompts.py generer            (re)génère docs/sdlc/prompts/
    python scripts/sdlc_prompts.py statut             validé / à valider / périmé
    python scripts/sdlc_prompts.py valider CIBLE      contexte, exigences, regles, conception,
                                                      ou un ticket (FP-39 ou 5.4)
    python scripts/sdlc_prompts.py verifier CIBLE     le travail peut-il commencer ? (code 0 = oui)

Sources : docs/sdlc/0x-*.md, docs/sdlc/tickets.json et docs/jira-backlog.csv.
Une validation porte sur un contenu précis : tout changement la rend périmée.
« valider » exige une réponse tapée au clavier : seule une personne doit la lancer.

Bibliothèque standard uniquement.
"""

from __future__ import annotations

import argparse
import getpass
import hashlib
import json
import re
import subprocess
import sys
import unicodedata
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True
from jira_push import Element, lire_backlog  # noqa: E402  (même dossier)

# Documents dans l'ordre du cycle : chacun se valide après le précédent.
DOCUMENTS = {
    "contexte": "01-contexte.md",
    "exigences": "02-exigences.md",
    "regles": "03-regles-metier.md",
    "conception": "04-conception.md",
}
TITRE_SECTION = re.compile(r"^### ((?:RM|CO|EX)-\d+)\b")

ROLES = {
    "developpement": "Tu es développeur sur ce projet. Tu réalises ce seul ticket.",
    "decision": "Tu prépares une décision humaine. Tu ne décides pas et tu ne modifies pas le code.",
    "livraison": "Tu livres du travail déjà fait. Chaque action sur le dépôt distant doit être demandée.",
}


class Projet:
    def __init__(self, racine: Path):
        self.racine = racine
        self.dossier = racine / "docs" / "sdlc"
        self.prompts = self.dossier / "prompts"
        self.fichier_validations = self.dossier / "validations.json"
        self.backlog = lire_backlog(racine / "docs" / "jira-backlog.csv")
        self.fiches = json.loads((self.dossier / "tickets.json").read_text(encoding="utf-8"))

    def lire(self, nom: str) -> str:
        return (self.dossier / nom).read_text(encoding="utf-8")

    # ---------- Sources ----------

    def sections(self) -> dict[str, str]:
        """Les sections « ### RM-xx », « ### CO-xx », « ### EX-xx » de tous les documents."""
        trouvees: dict[str, list[str]] = {}
        for nom in DOCUMENTS.values():
            courante = None
            for ligne in self.lire(nom).splitlines():
                titre = TITRE_SECTION.match(ligne)
                if titre:
                    courante = titre.group(1)
                    trouvees[courante] = [ligne]
                elif re.match(r"^#{1,3} ", ligne):
                    courante = None
                elif courante:
                    trouvees[courante].append(ligne)
        return {cle: "\n".join(lignes).strip() for cle, lignes in trouvees.items()}

    def resume_contexte(self) -> str:
        texte = self.lire(DOCUMENTS["contexte"])
        extrait = re.search(r"^## Résumé pour l'IA\s*\n(.*?)(?=^## |\Z)", texte, re.M | re.S)
        if not extrait:
            raise SystemExit("01-contexte.md : section « ## Résumé pour l'IA » introuvable")
        return extrait.group(1).strip()

    def tickets_restants(self) -> list[Element]:
        return [e for e in self.backlog if e.type == "Task" and e.statut != "Done"]

    # ---------- Génération ----------

    def construire(self, element: Element) -> str:
        fiche = self.fiches[element.ident]
        sections = self.sections()
        inconnues = [i for i in fiche["regles"] + fiche["conception"] if i not in sections]
        if inconnues:
            raise SystemExit(f"tickets.json {element.ident} : références inconnues {inconnues}")
        phase = next(e.resume for e in self.backlog if e.ident == element.parent)

        def liste(elements: list[str], vide: str = "Aucun.") -> str:
            return "\n".join(f"- {x}" for x in elements) if elements else vide

        def extraits(cles: list[str]) -> str:
            # Les titres « ### » des sources passent au niveau 3 sous la rubrique du prompt.
            return "\n\n".join(sections[c] for c in cles) if cles else "Aucune en particulier."

        blocs = [
            f"# Prompt — {fiche['jira']} : {element.resume}",
            "> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.\n"
            f"> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider {fiche['jira']}`",
            f"- Ticket Jira : {fiche['jira']} (backlog {element.ident})\n"
            f"- Phase du cycle SDLC : {phase}\n"
            f"- Priorité : {element.priorite}",
            f"## Rôle\n\n{ROLES[fiche['type']]}",
            f"## Contexte du projet\n\n{self.resume_contexte()}",
            f"## Objectif\n\n{element.description}",
            f"## Règles métier à respecter\n\n{extraits(fiche['regles'])}",
            f"## Conception à suivre\n\n{extraits(fiche['conception'])}",
            f"## Fichiers concernés\n\n{liste(fiche['fichiers'])}",
            f"## Critères d'acceptation\n\n{liste(fiche['criteres'])}",
            f"## Preuves à fournir\n\n{liste(fiche['verifications'])}",
            f"## Hors périmètre\n\n{liste(fiche['hors_perimetre'])}",
            "## Questions à trancher avant de commencer\n\n"
            + liste(fiche["questions"], "Aucune."),
            "## Méthode de travail\n\n"
            f"1. Lance `python scripts/sdlc_prompts.py verifier {fiche['jira']}`. "
            "Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.\n"
            "2. Si une question ci-dessus est sans réponse, pose-la et attends.\n"
            "3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.\n"
            "4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.\n"
            "5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.",
        ]
        return "\n\n".join(blocs) + "\n"

    def chemin_prompt(self, element: Element) -> Path:
        sans_accents = unicodedata.normalize("NFKD", element.resume).encode("ascii", "ignore").decode()
        titre = re.sub(r"[^a-z0-9]+", "-", sans_accents.lower()).strip("-")[:50].rstrip("-")
        return self.prompts / f"{self.fiches[element.ident]['jira']}-{titre}.md"

    def generer(self) -> int:
        self.prompts.mkdir(parents=True, exist_ok=True)
        restants = self.tickets_restants()
        manquantes = [e.ident for e in restants if e.ident not in self.fiches]
        ecrits = inchanges = 0
        for element in restants:
            if element.ident in manquantes:
                continue
            chemin = self.chemin_prompt(element)
            for ancien in self.prompts.glob(f"{self.fiches[element.ident]['jira']}-*.md"):
                if ancien != chemin:
                    ancien.unlink()
            contenu = self.construire(element)
            if chemin.exists() and chemin.read_text(encoding="utf-8") == contenu:
                inchanges += 1
            else:
                chemin.write_text(contenu, encoding="utf-8", newline="\n")
                ecrits += 1
        print(f"Prompts : {ecrits} écrit(s), {inchanges} inchangé(s) dans {self.prompts}")
        if manquantes:
            print(f"Sans fiche dans tickets.json (aucun prompt) : {', '.join(manquantes)}")
            return 1
        return 0

    # ---------- Validation ----------

    def validations(self) -> dict:
        if not self.fichier_validations.exists():
            return {}
        return json.loads(self.fichier_validations.read_text(encoding="utf-8"))

    def etat(self, cle: str, chemin: Path) -> str:
        validation = self.validations().get(cle)
        if validation is None:
            return "à valider"
        return "validé" if validation["empreinte"] == empreinte(chemin) else "périmé"

    def resoudre(self, cible: str) -> tuple[str, Path, Element | None]:
        if cible.lower() in DOCUMENTS:
            cle = cible.lower()
            return cle, self.dossier / DOCUMENTS[cle], None
        for element in self.tickets_restants():
            fiche = self.fiches.get(element.ident)
            if fiche and cible.upper() in (fiche["jira"], element.ident):
                return fiche["jira"], self.chemin_prompt(element), element
        raise SystemExit(f"Cible inconnue : {cible} (voir « statut »)")

    def obstacles(self, cle: str, chemin: Path, element: Element | None) -> list[str]:
        """Ce qui empêche de valider la cible (hors sa propre validation)."""
        noms = list(DOCUMENTS)
        prealables = noms if element else noms[: noms.index(cle)]
        problemes = [
            f"document « {nom} » : {etat}"
            for nom in prealables
            if (etat := self.etat(nom, self.dossier / DOCUMENTS[nom])) != "validé"
        ]
        if element:
            if not chemin.exists():
                problemes.append("prompt absent : lancez « generer »")
            elif chemin.read_text(encoding="utf-8") != self.construire(element):
                problemes.append("les sources ont changé : lancez « generer » puis relisez le prompt")
        return problemes

    def valider(self, cible: str, par: str | None) -> int:
        cle, chemin, element = self.resoudre(cible)
        problemes = self.obstacles(cle, chemin, element)
        if problemes:
            print(f"Impossible de valider {cle} pour l'instant :")
            for p in problemes:
                print(f"  - {p}")
            return 1
        if not est_interactif():
            print("Validation refusée : elle doit être tapée au clavier par une personne.")
            return 1

        print(f"À relire : {chemin}")
        if element:
            for question in self.fiches[element.ident]["questions"]:
                print(f"  Question ouverte : {question}")
        if input(f"Avez-vous relu ce fichier et validez-vous {cle} ? [o/N] ").strip().lower() not in (
            "o",
            "oui",
        ):
            print("Rien n'a été validé.")
            return 1

        validations = self.validations()
        validations[cle] = {
            "empreinte": empreinte(chemin),
            "date": datetime.now().strftime("%Y-%m-%d %H:%M"),
            "par": par or auteur_git() or getpass.getuser(),
        }
        self.fichier_validations.write_text(
            json.dumps(validations, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )
        print(f"{cle} validé.")
        return 0

    def verifier(self, cible: str) -> int:
        cle, chemin, element = self.resoudre(cible)
        problemes = self.obstacles(cle, chemin, element)
        etat = self.etat(cle, chemin) if chemin.exists() else "à valider"
        if etat != "validé":
            problemes.append(f"{cle} : {etat}")
        if problemes:
            print(f"STOP — le travail sur {cle} ne peut pas commencer :")
            for p in problemes:
                print(f"  - {p}")
            return 1
        print(f"OK — {cle} est validé : le travail peut commencer.")
        return 0

    def statut(self) -> int:
        print("Documents (à valider dans cet ordre)")
        for cle, nom in DOCUMENTS.items():
            print(f"  {self.etat(cle, self.dossier / nom):<10} {cle:<11} docs/sdlc/{nom}")
        print("\nPrompts des tickets restants")
        for element in self.tickets_restants():
            fiche = self.fiches.get(element.ident)
            if not fiche:
                print(f"  sans fiche  {element.ident}  {element.resume}")
                continue
            chemin = self.chemin_prompt(element)
            etat = self.etat(fiche["jira"], chemin) if chemin.exists() else "non généré"
            questions = f"  ({len(fiche['questions'])} question(s))" if fiche["questions"] else ""
            print(f"  {etat:<10} {fiche['jira']:<6} [{element.priorite:<6}] {element.resume}{questions}")
        return 0


def empreinte(chemin: Path) -> str:
    # Fins de ligne normalisées : Git sous Windows ne doit pas périmer une validation.
    return hashlib.sha256(chemin.read_text(encoding="utf-8").replace("\r\n", "\n").encode()).hexdigest()


def est_interactif() -> bool:
    return sys.stdin.isatty()


def auteur_git() -> str | None:
    try:
        sortie = subprocess.run(["git", "config", "user.name"], capture_output=True, text=True, encoding="utf-8")
    except OSError:
        return None
    return sortie.stdout.strip() or None


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    analyseur = argparse.ArgumentParser(description="Prompts SDLC et portail de validation.")
    analyseur.add_argument("commande", choices=["generer", "statut", "valider", "verifier"])
    analyseur.add_argument("cible", nargs="?", help="document ou ticket (valider, verifier)")
    analyseur.add_argument("--par", help="nom de la personne qui valide")
    analyseur.add_argument("--racine", type=Path, default=Path(__file__).resolve().parent.parent)
    args = analyseur.parse_args(argv)
    if args.commande in ("valider", "verifier") and not args.cible:
        analyseur.error(f"« {args.commande} » demande une cible")

    projet = Projet(args.racine)
    if args.commande == "generer":
        return projet.generer()
    if args.commande == "statut":
        return projet.statut()
    if args.commande == "valider":
        return projet.valider(args.cible, args.par)
    return projet.verifier(args.cible)


if __name__ == "__main__":
    sys.exit(main())
