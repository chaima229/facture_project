# Prompt — FP-54 : Autres documents : devis et avoirs

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-54`

- Ticket Jira : FP-54 (backlog 7.5)
- Phase du cycle SDLC : Maintenance et évolutions
- Priorité : Low

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Réutiliser le modèle pour des devis et des avoirs, avec leur propre numérotation.

## Règles métier à respecter

### RM-01 — Modèle unique
Origine : **Demandé**.
Toute facture suit le même modèle : bandeau « FACTURE » et numéro ; date et émetteur à gauche ; encadré client à droite ; tableau Désignation / Quantité / Prix unitaire / Total (MAD) d'au moins 7 lignes ; « Total net à payer » ; montant en lettres ; mode de règlement ; signature ; pied de page légal.

### RM-03 — Numéro automatique
Origine : **Demandé**.
Le numéro proposé est le plus grand numéro existant + 1 (1 si la base est vide), affiché sur 6 chiffres : `000004`.

### RM-04 — Unicité
Origine : **Choix par défaut**.
Le numéro proposé reste modifiable (de 1 à 999 999), pour reprendre une numérotation commencée avant l'application. Deux factures ne peuvent pas avoir le même numéro : la seconde est refusée.

### RM-07 — Prix TTC, sans calcul fiscal
Origine : **Demandé**, interprété (Q6).
Les prix saisis sont TTC. L'application ne calcule ni HT, ni TVA, ni impôt. Devise : MAD.

### RM-13 — Liste des factures
Origine : **Demandé**.
La liste montre au minimum le numéro, le client, le montant et le statut.

## Conception à suivre

### CO-03 — Modèle de données

Table `factures` :

| Colonne | Type | Remarque |
| --- | --- | --- |
| `id` | entier | clé technique |
| `numero` | entier unique | affiché sur 6 chiffres |
| `dateFacture` | texte `AAAA-MM-JJ` | |
| `clientNom`, `clientIce`, `clientAdresse` | texte | nom insensible à la casse |
| `lignes` | JSON | `designation`, `quantite`, `prixUnitaireCentimes` |
| `totalCentimes` | entier | |
| `modeReglement` | texte | |
| `statut` | `DECLAREE` ou `NON_DECLAREE` | contrainte CHECK |
| `dateDeclaration` | texte, facultatif | |
| `createdAt`, `updatedAt` | date | |

Toute évolution du schéma passe par une **nouvelle migration** ; jamais `synchronize`. Aucune migration ne détruit de données (l'ancienne table est conservée sous `factures_v1`).

### CO-04 — API

Préfixe `/api`. Validation avec `class-validator` ; champs inconnus refusés.

| Route | Rôle |
| --- | --- |
| `GET /factures` | liste (`annee`, `trimestre`, `statut`, `q`) |
| `GET /factures/resume` | nombres par trimestre |
| `GET /factures/prochain-numero` | numéro suivant |
| `GET /factures/clients` | clients connus |
| `GET /factures/:id` et `/:id/pdf` | détail et PDF |
| `POST /factures`, `PATCH /factures/:id`, `DELETE /factures/:id` | écriture |
| `PATCH /factures/:id/statut` | déclarée / non déclarée |

Erreurs : 400 saisie invalide, 404 introuvable, 409 numéro pris, 503 émetteur non configuré. Une mise à jour utilise `repo.update` et vérifie le nombre de lignes touchées.

### CO-05 — Génération du PDF

`facture-pdf.ts` dessine la page A4 avec des coordonnées fixes et les polices standard Helvetica et Times. Le pied de page est ancré en bas. La hauteur des lignes s'adapte à la désignation.

Limites connues : aucune protection si le tableau devient assez haut pour atteindre la signature ou le pied de page (ticket FP-39) ; les caractères non latins ne s'impriment pas (FP-52).

### CO-06 — Interface

Un écran unique : en-tête (année, « Nouvelle facture »), message après génération avec lien PDF, quatre cartes de trimestre, formulaire en place, liste filtrable. Libellés en français, thème clair ou sombre selon le système, utilisable à 390 px de large.

## Fichiers concernés

- src/factures/
- src/database/migrations/
- client/src/

## Critères d'acceptation

- Devis et avoirs ont leur propre numérotation et leur propre titre sur le PDF.
- Les factures existantes et leurs numéros ne changent pas.
- Les devis ne comptent pas dans les trimestres.

## Preuves à fournir

- Test de la migration sur une base contenant des factures.

## Hors périmètre

- Transformer un devis en facture, sauf demande.

## Questions à trancher avant de commencer

- Un avoir doit-il être rattaché à une facture ? Compte-t-il dans le trimestre ?

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-54`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
