# Prompt — FP-40 : Automatiser le scénario navigateur dans le dépôt

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-40`

- Ticket Jira : FP-40 (backlog 5.5)
- Phase du cycle SDLC : Tests et qualité
- Priorité : Medium

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Le scénario de 4.6 a été exécuté depuis un script hors du dépôt. Le versionner (Playwright) et le lancer en CI.

## Règles métier à respecter

### RM-03 — Numéro automatique
Origine : **Demandé**.
Le numéro proposé est le plus grand numéro existant + 1 (1 si la base est vide), affiché sur 6 chiffres : `000004`.

### RM-10 — Statut
Origine : **Demandé**.
Chaque facture est « Déclarée » ou « Non déclarée ». Par défaut : « Non déclarée ».

### RM-12 — Trimestre
Origine : **Demandé** (regroupement trimestriel) ; base de calcul par **choix par défaut** (Q4).
Le trimestre d'une facture est celui de sa date de facture.

### RM-13 — Liste des factures
Origine : **Demandé**.
La liste montre au minimum le numéro, le client, le montant et le statut.

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

## Conception à suivre

### CO-06 — Interface

Un écran unique : en-tête (année, « Nouvelle facture »), message après génération avec lien PDF, quatre cartes de trimestre, formulaire en place, liste filtrable. Libellés en français, thème clair ou sombre selon le système, utilisable à 390 px de large.

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

## Fichiers concernés

- package.json
- e2e-ui/ (nouveau)
- playwright.config.ts (nouveau)

## Critères d'acceptation

- Le scénario couvre : création avec numéro automatique, lien PDF, changement de statut, carte du trimestre, pré-remplissage du client, filtres, modification, suppression, affichage à 390 px.
- Une seule commande (npm run test:ui) construit l'application, la démarre sur une base et un DATA_DIR temporaires, puis l'arrête.
- Aucune erreur dans la console du navigateur.

## Preuves à fournir

- Sortie de la commande, exécutée deux fois de suite avec succès.

## Hors périmètre

- Tests de composants isolés (FP-41).

## Questions à trancher avant de commencer

Aucune.

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-40`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
