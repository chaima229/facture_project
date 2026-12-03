# Prompt — FP-42 : Revue de code assistée par IA avant chaque merge

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-42`

- Ticket Jira : FP-42 (backlog 5.7)
- Phase du cycle SDLC : Tests et qualité
- Priorité : Medium

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Revue IA du diff (bugs, sécurité, conventions) puis revue humaine ; consignée dans la pull request.

## Règles métier à respecter

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

## Conception à suivre

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

### CO-10 — Livraison et maintenance

- Une tâche = un ticket Jira = une branche = une pull request.
- Commit et push seulement sur demande. Aucun secret ni fichier de `data/` dans le dépôt.
- Statut suivi dans `docs/jira-backlog.csv` puis envoyé à Jira avec `scripts/jira_push.py`.
- Sauvegarde de `data/` avant toute migration sur de vraies factures.

## Fichiers concernés

- .github/pull_request_template.md (nouveau)
- docs/sdlc/README.md

## Critères d'acceptation

- Un modèle de pull request demande : ticket Jira, prompt validé, règles RM concernées, preuves de tests, vérification qu'aucune donnée personnelle n'est ajoutée.
- La revue IA du diff, puis la revue humaine, sont décrites en quelques étapes.

## Preuves à fournir

- Le modèle appliqué à une première pull request.

## Hors périmètre

- Fusion automatique.

## Questions à trancher avant de commencer

- Voulez-vous protéger la branche main (pull request obligatoire) ?

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-42`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
