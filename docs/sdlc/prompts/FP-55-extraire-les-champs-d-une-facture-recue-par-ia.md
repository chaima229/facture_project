# Prompt — FP-55 : Extraire les champs d'une facture reçue par IA

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-55`

- Ticket Jira : FP-55 (backlog 7.6)
- Phase du cycle SDLC : Maintenance et évolutions
- Priorité : Low

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Pré-remplir une facture à partir d'un PDF ou d'une photo ; l'utilisateur valide toujours avant enregistrement.

## Règles métier à respecter

### RM-06 — Contenu d'une facture
Origine : **Choix par défaut** (Q5).
Obligatoires : date réelle, nom du client (200 caractères au plus), 1 à 12 lignes. Chaque ligne : désignation (1 à 200 caractères), quantité de plus de 0 à 1 000, prix unitaire de 0 à 10 000 000, deux décimales au plus. Facultatifs : ICE (50) et adresse (500) du client.

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

## Conception à suivre

### CO-06 — Interface

Un écran unique : en-tête (année, « Nouvelle facture »), message après génération avec lien PDF, quatre cartes de trimestre, formulaire en place, liste filtrable. Libellés en français, thème clair ou sombre selon le système, utilisable à 390 px de large.

### CO-08 — Sécurité

Écoute sur `127.0.0.1` par défaut. Pas de télémétrie. Requêtes paramétrées. Tout envoi à un service externe demande un accord explicite. Avant d'héberger : authentification sur toutes les routes `/api`, PDF compris.

## Fichiers concernés

- src/
- client/src/

## Critères d'acceptation

- Les champs proposés restent modifiables et rien n'est enregistré sans validation.
- Aucun document n'est envoyé à un service externe sans consentement explicite affiché.
- Une extraction ratée laisse la saisie manuelle intacte.

## Preuves à fournir

- Mesure sur un petit jeu d'exemples fictifs : champs corrects, champs faux.

## Hors périmètre

- Enregistrement automatique.

## Questions à trancher avant de commencer

- Quels documents voulez-vous importer, et pour quoi faire ?
- Acceptez-vous un service d'IA externe, avec quel budget ?

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-55`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
