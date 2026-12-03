# Prompt — FP-39 : Vérifier le PDF sur des cas variés

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-39`

- Ticket Jira : FP-39 (backlog 5.4)
- Phase du cycle SDLC : Tests et qualité
- Priorité : High

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

À FAIRE : 12 lignes, désignations très longues, adresse client longue, montants à centimes, très gros montants, caractères accentués.
Critère d'acceptation : une seule page A4 propre dans chaque cas.

## Règles métier à respecter

### RM-01 — Modèle unique
Origine : **Demandé**.
Toute facture suit le même modèle : bandeau « FACTURE » et numéro ; date et émetteur à gauche ; encadré client à droite ; tableau Désignation / Quantité / Prix unitaire / Total (MAD) d'au moins 7 lignes ; « Total net à payer » ; montant en lettres ; mode de règlement ; signature ; pied de page légal.

### RM-06 — Contenu d'une facture
Origine : **Choix par défaut** (Q5).
Obligatoires : date réelle, nom du client (200 caractères au plus), 1 à 12 lignes. Chaque ligne : désignation (1 à 200 caractères), quantité de plus de 0 à 1 000, prix unitaire de 0 à 10 000 000, deux décimales au plus. Facultatifs : ICE (50) et adresse (500) du client.

### RM-08 — Totaux
Origine : **Choix par défaut** (Q6).
Total d'une ligne = quantité × prix unitaire, arrondi au centime. Total de la facture = somme des lignes. Les montants sont stockés en centimes entiers.

### RM-09 — Montant en lettres
Origine : **Demandé** (présent sur le modèle).
« Arrêté la présente facture à la somme de : … dirhams [et … centimes] TTC », en français avec les accords (cent, quatre-vingts, mille, million).

## Conception à suivre

### CO-05 — Génération du PDF

`facture-pdf.ts` dessine la page A4 avec des coordonnées fixes et les polices standard Helvetica et Times. Le pied de page est ancré en bas. La hauteur des lignes s'adapte à la désignation.

Limites connues : aucune protection si le tableau devient assez haut pour atteindre la signature ou le pied de page (ticket FP-39) ; les caractères non latins ne s'impriment pas (FP-52).

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

## Fichiers concernés

- src/factures/facture-pdf.ts
- src/factures/lettres.ts
- test/

## Critères d'acceptation

- Cas testés : 1 ligne, 12 lignes, 12 désignations de 200 caractères, adresse client de 500 caractères, montants à centimes, montant maximal, caractères accentués.
- Chaque cas tient proprement sur une page A4, sans chevauchement avec la signature ni le pied de page ; sinon la saisie est refusée avec un message clair.
- Risque déjà identifié par lecture du code, non encore reproduit : un tableau très haut n'a aucune protection.

## Preuves à fournir

- Une image de chaque cas.
- Un test automatique du nombre de pages.

## Hors périmètre

- Changer le modèle visuel.
- Caractères non latins (FP-52).

## Questions à trancher avant de commencer

- En cas de débordement : réduire la police, passer sur une 2e page, ou limiter la saisie ?

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-39`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
