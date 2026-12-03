#!/usr/bin/env python3
"""Crée dans Jira les tickets de docs/jira-backlog.csv (epics, tâches, statuts).

    python scripts/jira_push.py --dry-run    aperçu, sans connexion
    python scripts/jira_push.py              création (demande le site, l'e-mail et le jeton)

Identifiants : variables JIRA_URL, JIRA_EMAIL, JIRA_API_TOKEN, sinon demandés au clavier.
Jeton : https://id.atlassian.com/manage-profile/security/api-tokens
Le jeton n'est jamais écrit sur le disque.

Relancer le script ne crée pas de doublons : chaque ticket porte l'étiquette backlog-<id>.
Un statut avance mais ne recule jamais : une tâche terminée à la main dans Jira le reste.

Bibliothèque standard uniquement, rien à installer.
"""

from __future__ import annotations

import argparse
import base64
import csv
import getpass
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path

CSV_PAR_DEFAUT = Path(__file__).resolve().parent.parent / "docs" / "jira-backlog.csv"
PASSERELLE = "https://api.atlassian.com/ex/jira"

# La catégorie d'un statut ne dépend pas de la langue du site (« Done » ou « Terminé »).
CATEGORIES = {"To Do": "new", "In Progress": "indeterminate", "Done": "done"}
RANG = {"new": 0, "indeterminate": 1, "done": 2}
NOMS_PREFERES = {"done", "terminé", "terminée", "fini", "in progress", "en cours"}
MOTS_ABANDON = ("annul", "cancel", "won't", "reject", "rejet", "abandon", "duplicat")
CHAMP_NOM_EPIC = "com.pyxis.greenhopper.jira:gh-epic-label"


@dataclass
class Element:
    ident: str
    type: str  # « Epic » ou « Task »
    resume: str
    description: str
    priorite: str
    statut: str
    parent: str
    etiquettes: list[str]

    @property
    def marque(self) -> str:
        return f"backlog-{self.ident}"


def lire_backlog(chemin: Path) -> list[Element]:
    with chemin.open(encoding="utf-8-sig", newline="") as fichier:
        lignes = list(csv.reader(fichier))
    entetes = lignes[0]
    col = {nom: i for i, nom in enumerate(entetes) if nom != "Labels"}
    cols_etiquettes = [i for i, nom in enumerate(entetes) if nom == "Labels"]

    elements = [
        Element(
            ident=ligne[col["Issue Id"]],
            type=ligne[col["Issue Type"]],
            resume=ligne[col["Summary"]],
            description=ligne[col["Description"]],
            priorite=ligne[col["Priority"]],
            statut=ligne[col["Status"]],
            parent=ligne[col["Parent"]],
            etiquettes=[ligne[i] for i in cols_etiquettes if ligne[i]],
        )
        for ligne in lignes[1:]
        if ligne
    ]

    idents = {e.ident for e in elements}
    if len(idents) != len(elements):
        raise SystemExit("CSV invalide : identifiants en double")
    for e in elements:
        if e.type not in ("Epic", "Task"):
            raise SystemExit(f"CSV invalide : type inconnu « {e.type} » ({e.ident})")
        if e.statut not in CATEGORIES:
            raise SystemExit(f"CSV invalide : statut inconnu « {e.statut} » ({e.ident})")
        if e.parent and e.parent not in idents:
            raise SystemExit(f"CSV invalide : parent inconnu « {e.parent} » ({e.ident})")
    # Les epics d'abord : leurs tâches ont besoin de leur clé.
    return sorted(elements, key=lambda e: e.type != "Epic")


class ErreurJira(Exception):
    def __init__(self, code: int, message: str, champs: dict | None = None):
        super().__init__(f"Jira {code} : {message}" if code else message)
        self.code = code
        self.champs = champs or {}


class Jira:
    def __init__(self, base: str, email: str, jeton: str):
        self.base = base
        secret = base64.b64encode(f"{email}:{jeton}".encode()).decode()
        self.entetes = {
            "Authorization": f"Basic {secret}",
            "Accept": "application/json",
            "Content-Type": "application/json",
        }

    def appel(self, methode: str, chemin: str, corps: dict | None = None):
        donnees = None if corps is None else json.dumps(corps).encode("utf-8")
        for essai in range(5):
            requete = urllib.request.Request(
                self.base + chemin, data=donnees, method=methode, headers=self.entetes
            )
            try:
                with urllib.request.urlopen(requete, timeout=30) as reponse:
                    texte = reponse.read()
                    return json.loads(texte) if texte else None
            except urllib.error.HTTPError as erreur:
                # 429 = trop de requêtes : Jira n'a rien fait, on peut recommencer.
                if erreur.code == 429 and essai < 4:
                    time.sleep(float(erreur.headers.get("Retry-After") or 2**essai))
                    continue
                brut = erreur.read().decode("utf-8", "replace")
                try:
                    infos = json.loads(brut)
                except ValueError:
                    infos = {}
                champs = infos.get("errors") or {}
                messages = list(infos.get("errorMessages") or [])
                if infos.get("message"):
                    messages.append(infos["message"])
                messages += [f"{cle} : {valeur}" for cle, valeur in champs.items()]
                raise ErreurJira(erreur.code, " ; ".join(messages) or brut[:200], champs) from None
            except urllib.error.URLError as erreur:
                raise ErreurJira(0, f"Connexion impossible à {self.base} : {erreur.reason}") from None


def normaliser_site(saisie: str) -> str:
    """Accepte « monsite », « monsite.atlassian.net » ou l'adresse complète d'une page Jira."""
    saisie = saisie.strip()
    if "://" not in saisie:
        saisie = "https://" + saisie
    morceaux = urllib.parse.urlsplit(saisie)
    hote = morceaux.netloc
    if "." not in hote and ":" not in hote:
        hote += ".atlassian.net"
    return f"{morceaux.scheme}://{hote}"


def se_connecter(site: str, email: str, jeton: str) -> tuple[Jira, dict]:
    jira = Jira(site, email, jeton)
    try:
        return jira, jira.appel("GET", "/rest/api/3/myself")
    except ErreurJira as erreur:
        if erreur.code != 401:
            raise
    # Un jeton « avec portées » n'est accepté que par la passerelle api.atlassian.com.
    try:
        with urllib.request.urlopen(f"{site}/_edge/tenant_info", timeout=30) as reponse:
            cloud_id = json.load(reponse)["cloudId"]
        jira = Jira(f"{PASSERELLE}/{cloud_id}", email, jeton)
        return jira, jira.appel("GET", "/rest/api/3/myself")
    except (ErreurJira, urllib.error.URLError, ValueError, KeyError):
        raise ErreurJira(
            401,
            "e-mail ou jeton refusé. Vérifiez l'e-mail de votre compte Atlassian et créez un "
            "jeton sur https://id.atlassian.com/manage-profile/security/api-tokens",
        ) from None


def types_de_tickets(projet: dict) -> tuple[dict | None, dict]:
    """Retrouve les types « Epic » et « Task » du projet, quelle que soit la langue."""
    types = [t for t in projet.get("issueTypes", []) if not t.get("subtask")]

    def nom(t: dict) -> str:
        return t["name"].strip().lower()

    epic = next(
        (t for t in types if t.get("hierarchyLevel") == 1 or nom(t) in ("epic", "épopée")), None
    )
    standards = [t for t in types if t is not epic and t.get("hierarchyLevel", 0) == 0]
    preferes = ("task", "tâche", "story", "récit", "user story")
    tache = next((t for n in preferes for t in standards if nom(t) == n), None)
    tache = tache or (standards[0] if standards else None)
    if tache is None:
        raise ErreurJira(0, "Aucun type de ticket utilisable dans cet espace")
    return epic, tache


def tickets_existants(jira: Jira, cle: str) -> list[dict]:
    tickets: list[dict] = []
    suite = None
    while True:
        corps = {
            "jql": f'project = "{cle}"',
            "fields": ["summary", "labels", "status"],
            "maxResults": 100,
        }
        if suite:
            corps["nextPageToken"] = suite
        page = jira.appel("POST", "/rest/api/3/search/jql", corps)
        tickets += page.get("issues", [])
        suite = page.get("nextPageToken")
        if not suite or page.get("isLast"):
            return tickets


def retrouver(element: Element, tickets: list[dict]) -> tuple[dict | None, str]:
    """Ticket déjà présent : par étiquette, sinon par titre identique (import manuel)."""
    for ticket in tickets:
        if element.marque in ticket["fields"].get("labels", []):
            return ticket, "etiquette"
    titre = element.resume.strip().lower()
    for ticket in tickets:
        etiquettes = ticket["fields"].get("labels", [])
        if ticket["fields"]["summary"].strip().lower() == titre and not any(
            e.startswith("backlog-") for e in etiquettes
        ):
            return ticket, "titre"
    return None, ""


def en_adf(texte: str) -> dict:
    """L'API v3 attend les descriptions au format Atlassian Document Format."""
    paragraphes = [
        {"type": "paragraph", "content": [{"type": "text", "text": ligne}]}
        for ligne in texte.split("\n")
        if ligne.strip()
    ]
    return {"type": "doc", "version": 1, "content": paragraphes}


def champ_nom_epic(jira: Jira) -> str | None:
    for champ in jira.appel("GET", "/rest/api/3/field"):
        if champ.get("schema", {}).get("custom") == CHAMP_NOM_EPIC:
            return champ["id"]
    return None


def creer_ticket(
    jira: Jira, cle: str, element: Element, type_id: str, parent: str | None
) -> tuple[str, list[str]]:
    champs = {
        "project": {"key": cle},
        "issuetype": {"id": type_id},
        "summary": element.resume,
        "description": en_adf(element.description),
        "labels": [*element.etiquettes, element.marque],
        "priority": {"name": element.priorite},
    }
    if parent:
        champs["parent"] = {"key": parent}

    retires: list[str] = []
    for _ in range(4):
        try:
            return jira.appel("POST", "/rest/api/3/issue", {"fields": champs})["key"], retires
        except ErreurJira as erreur:
            if erreur.code != 400:
                raise
            # Certains espaces exigent « Epic Name » ou n'affichent pas la priorité.
            nom_epic = champ_nom_epic(jira) if element.type == "Epic" else None
            facultatifs = [c for c in ("priority", "labels") if c in erreur.champs and c in champs]
            if nom_epic and nom_epic in erreur.champs and nom_epic not in champs:
                champs[nom_epic] = element.resume
            elif facultatifs:
                for champ in facultatifs:
                    del champs[champ]
                    retires.append(champ)
            else:
                raise
    raise ErreurJira(400, f"Création impossible : {element.resume}")


def meilleure_transition(transitions: list[dict], categorie: str) -> dict | None:
    candidates = [
        t
        for t in transitions
        if t["to"]["statusCategory"]["key"] == categorie
        and not any(mot in t["to"]["name"].lower() for mot in MOTS_ABANDON)
    ]
    preferee = next((t for t in candidates if t["to"]["name"].lower() in NOMS_PREFERES), None)
    return preferee or (candidates[0] if candidates else None)


def avancer_statut(jira: Jira, ticket: str, cible: str) -> str:
    """Avance le ticket jusqu'à la catégorie visée : « avance », « inchange » ou « impossible »."""
    bouge = False
    for _ in range(3):
        fiche = jira.appel("GET", f"/rest/api/3/issue/{ticket}?fields=status")
        actuelle = fiche["fields"]["status"]["statusCategory"]["key"]
        if RANG.get(actuelle, 0) >= RANG[cible]:
            return "avance" if bouge else "inchange"
        transitions = jira.appel("GET", f"/rest/api/3/issue/{ticket}/transitions")["transitions"]
        choix = meilleure_transition(transitions, cible)
        # Certains flux imposent de passer par « En cours » avant « Terminé ».
        if choix is None and cible == "done" and actuelle == "new":
            choix = meilleure_transition(transitions, "indeterminate")
        if choix is None:
            return "impossible"
        jira.appel(
            "POST", f"/rest/api/3/issue/{ticket}/transitions", {"transition": {"id": choix["id"]}}
        )
        bouge = True
    return "impossible"


def apercu(elements: list[Element]) -> None:
    for epic in (e for e in elements if e.type == "Epic"):
        print(f"\n{epic.ident}  {epic.resume}  [{epic.statut}]")
        for tache in (e for e in elements if e.parent == epic.ident):
            print(f"    {tache.ident:<5} [{tache.statut:<11}] {tache.resume}")


def resume_backlog(elements: list[Element]) -> str:
    taches = [e for e in elements if e.type == "Task"]
    comptes = {s: sum(1 for t in taches if t.statut == s) for s in CATEGORIES}
    return (
        f"{len(elements) - len(taches)} epics, {len(taches)} tâches : "
        f"{comptes['Done']} terminées, {comptes['In Progress']} en cours, "
        f"{comptes['To Do']} à faire"
    )


def pousser(args: argparse.Namespace, elements: list[Element]) -> int:
    site = normaliser_site(
        args.url or os.environ.get("JIRA_URL") or input("Adresse de votre Jira (xxx.atlassian.net) : ")
    )
    email = args.email or os.environ.get("JIRA_EMAIL") or input("E-mail du compte Atlassian : ")
    jeton = os.environ.get("JIRA_API_TOKEN") or getpass.getpass("Jeton d'API (saisie masquée) : ")
    cle = args.projet.upper()

    jira, moi = se_connecter(site, email.strip(), jeton.strip())
    print(f"\nConnecté : {moi.get('displayName', email)} sur {site}")
    projet = jira.appel("GET", f"/rest/api/3/project/{urllib.parse.quote(cle)}")
    type_epic, type_tache = types_de_tickets(projet)
    print(f"Espace {cle} : {projet.get('name', '')}")
    if type_epic is None:
        print("Attention : pas de type « Epic » ici ; les phases seront de simples tickets.")

    existants = tickets_existants(jira, cle)
    trouves = {e.ident: retrouver(e, existants) for e in elements}
    a_creer = [e for e in elements if trouves[e.ident][0] is None]
    par_titre = [(e, t) for e in elements for t, mode in [trouves[e.ident]] if mode == "titre"]
    print(f"\nÀ créer : {len(a_creer)}   Déjà présents : {len(elements) - len(a_creer)}")
    if par_titre:
        print("Reconnus par leur titre (réutilisés, leur statut pourra avancer) :")
        for element, ticket in par_titre:
            print(f"    {ticket['key']}  {element.resume}")

    if not args.oui and input(f"\nContinuer dans l'espace {cle} ? [o/N] ").strip().lower() not in (
        "o",
        "oui",
    ):
        print("Annulé : rien n'a été modifié.")
        return 1

    cles: dict[str, str] = {}
    crees = avances = 0
    avertissements: list[str] = []
    for element in elements:
        ticket, _ = trouves[element.ident]
        if ticket:
            cles[element.ident] = ticket["key"]
            action = "existe "
        else:
            est_epic = element.type == "Epic"
            type_id = (type_epic if est_epic and type_epic else type_tache)["id"]
            parent = cles.get(element.parent) if type_epic else None
            cles[element.ident], retires = creer_ticket(jira, cle, element, type_id, parent)
            crees += 1
            action = "créé   "
            if retires:
                avertissements.append(f"{cles[element.ident]} : champ(s) refusé(s) {', '.join(retires)}")

        cible = CATEGORIES[element.statut]
        if cible != "new":
            try:
                resultat = avancer_statut(jira, cles[element.ident], cible)
            except ErreurJira as erreur:
                resultat = "impossible"
                avertissements.append(f"{cles[element.ident]} : {erreur}")
            if resultat == "avance":
                avances += 1
            elif resultat == "impossible":
                avertissements.append(
                    f"{cles[element.ident]} : statut « {element.statut} » à mettre à la main"
                )
        print(f"  {action} {cles[element.ident]:<8} [{element.statut:<11}] {element.resume}")

    print(f"\nTerminé : {crees} ticket(s) créé(s), {avances} statut(s) avancé(s).")
    for message in avertissements:
        print(f"  Attention : {message}")
    print(f"Voir : {site}/browse/{cle}")
    return 0


def main(argv: list[str] | None = None) -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    analyseur = argparse.ArgumentParser(description="Crée les tickets du backlog dans Jira.")
    analyseur.add_argument("--url", help="adresse du site (ou variable JIRA_URL)")
    analyseur.add_argument("--email", help="e-mail du compte (ou variable JIRA_EMAIL)")
    analyseur.add_argument("--projet", default=os.environ.get("JIRA_PROJECT", "FP"), help="clé de l'espace (FP)")
    analyseur.add_argument("--csv", type=Path, default=CSV_PAR_DEFAUT, help="fichier du backlog")
    analyseur.add_argument("--dry-run", action="store_true", help="aperçu sans connexion")
    analyseur.add_argument("--oui", action="store_true", help="ne pas demander de confirmation")
    args = analyseur.parse_args(argv)

    elements = lire_backlog(args.csv)
    print(f"Backlog : {resume_backlog(elements)}")
    if args.dry_run:
        apercu(elements)
        print("\nAperçu seulement : rien n'a été envoyé à Jira.")
        return 0

    try:
        return pousser(args, elements)
    except ErreurJira as erreur:
        print(f"\nÉchec : {erreur}", file=sys.stderr)
        print("Vous pouvez relancer le script : les tickets déjà créés ne seront pas dupliqués.")
        return 1
    except (KeyboardInterrupt, EOFError):
        print("\nInterrompu.")
        return 130


if __name__ == "__main__":
    sys.exit(main())
