# Prompt — FP-46 : Sauvegarder data/ automatiquement

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-46`

- Ticket Jira : FP-46 (backlog 6.4)
- Phase du cycle SDLC : Déploiement et livraison
- Priorité : High

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Copie datée de la base, de emetteur.json et de signature.png hors du dépôt, rotation, test de restauration. Risque principal : perte des factures émises.

## Règles métier à respecter

### RM-16 — PDF régénéré
Origine : **Comportement actuel** ; correction prévue (FP-51).
Le PDF n'est pas conservé : il est reconstruit à chaque ouverture avec les informations actuelles de l'émetteur. Une ancienne facture peut donc changer.

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

## Conception à suivre

### CO-07 — Données locales et configuration

`data/` contient la base, `emetteur.json` et `signature.png` (relus à chaque PDF). Variables : `PORT`, `HOST`, `DATA_DIR`, `DATABASE_FILE`. Modèle à copier : `emetteur.example.json`.

### CO-10 — Livraison et maintenance

- Une tâche = un ticket Jira = une branche = une pull request.
- Commit et push seulement sur demande. Aucun secret ni fichier de `data/` dans le dépôt.
- Statut suivi dans `docs/jira-backlog.csv` puis envoyé à Jira avec `scripts/jira_push.py`.
- Sauvegarde de `data/` avant toute migration sur de vraies factures.

## Fichiers concernés

- scripts/sauvegarde.py (nouveau)
- README.md

## Critères d'acceptation

- La base est copiée de façon cohérente même si l'application tourne (API de sauvegarde SQLite), avec emetteur.json et signature.png.
- Les copies sont datées, hors du dépôt, avec rotation.
- La restauration est documentée et testée.

## Preuves à fournir

- Sauvegarde puis restauration dans un dossier temporaire, contenu comparé.

## Hors périmètre

- Envoi vers un service en ligne sans accord explicite.

## Questions à trancher avant de commencer

- Où conserver les copies (disque externe, autre) ?
- Faut-il les chiffrer ? Elles contiennent le RIB et la signature.

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-46`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
