# Prompt — FP-45 : Intégration continue GitHub Actions

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-45`

- Ticket Jira : FP-45 (backlog 6.3)
- Phase du cycle SDLC : Déploiement et livraison
- Priorité : High

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

À chaque push et pull request : npm ci, lint, typecheck, tests unitaires et e2e, build.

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

- .github/workflows/ci.yml (nouveau)

## Critères d'acceptation

- À chaque push et pull request : npm ci, typecheck, lint, tests unitaires, tests e2e, build, sur Node 22.
- Le flux n'utilise aucun secret et ne dépend d'aucun fichier de data/.

## Preuves à fournir

- Une exécution verte sur GitHub.
- Une exécution rouge provoquée par un test cassé sur une branche d'essai.

## Hors périmètre

- Déploiement automatique.

## Questions à trancher avant de commencer

Aucune.

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-45`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
