# Prompt — FP-41 : Tests des composants React

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-41`

- Ticket Jira : FP-41 (backlog 5.6)
- Phase du cycle SDLC : Tests et qualité
- Priorité : Medium

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Vitest + Testing Library : formulaire (total en direct, pré-remplissage), tableau (bascule du statut), cartes de résumé.

## Règles métier à respecter

### RM-04 — Unicité
Origine : **Choix par défaut**.
Le numéro proposé reste modifiable (de 1 à 999 999), pour reprendre une numérotation commencée avant l'application. Deux factures ne peuvent pas avoir le même numéro : la seconde est refusée.

### RM-08 — Totaux
Origine : **Choix par défaut** (Q6).
Total d'une ligne = quantité × prix unitaire, arrondi au centime. Total de la facture = somme des lignes. Les montants sont stockés en centimes entiers.

### RM-10 — Statut
Origine : **Demandé**.
Chaque facture est « Déclarée » ou « Non déclarée ». Par défaut : « Non déclarée ».

### RM-19 — Mode de règlement
Origine : **Choix par défaut**.
« Virement » par défaut ; texte libre de 50 caractères au plus, avec les suggestions Espèces, Chèque, Carte bancaire.

## Conception à suivre

### CO-02 — Organisation du code

| Dossier | Contenu |
| --- | --- |
| `src/factures/` | entité, DTO, service, contrôleur, `facture-pdf.ts`, `lettres.ts`, `calculs.ts`, `emetteur.service.ts` |
| `src/database/migrations/` | évolutions du schéma |
| `client/src/` | `App.tsx`, `components/`, `api.ts`, `types.ts` |
| `test/` | tests e2e |
| `scripts/` | outils (Jira, prompts SDLC) en Python, bibliothèque standard |
| `data/` | données personnelles, hors Git |

Conventions : ESM (imports relatifs en `.js` côté serveur) ; logique et requêtes dans les services, pas dans les contrôleurs ; français pour les noms métier, messages et commentaires ; `client/` a son propre `tsconfig.json`.

### CO-06 — Interface

Un écran unique : en-tête (année, « Nouvelle facture »), message après génération avec lien PDF, quatre cartes de trimestre, formulaire en place, liste filtrable. Libellés en français, thème clair ou sombre selon le système, utilisable à 390 px de large.

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

## Fichiers concernés

- client/src/components/
- client/src/
- vitest.config.ts
- package.json

## Critères d'acceptation

- FactureForm : total en direct, ajout et retrait de lignes (1 à 12), pré-remplissage du client connu, affichage d'une erreur 409.
- FactureTable : bascule du statut et lien PDF.
- ResumeTrimestres : compteurs et sélection.
- Les tests s'exécutent avec npm test sans casser les tests serveur.

## Preuves à fournir

- Sortie de npm test.
- Un test volontairement cassé échoue bien.

## Hors périmètre

- Refonte des composants.

## Questions à trancher avant de commencer

Aucune.

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-41`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
