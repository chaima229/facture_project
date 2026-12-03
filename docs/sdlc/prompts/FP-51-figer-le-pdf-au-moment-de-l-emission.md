# Prompt — FP-51 : Figer le PDF au moment de l'émission

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-51`

- Ticket Jira : FP-51 (backlog 7.2)
- Phase du cycle SDLC : Maintenance et évolutions
- Priorité : High

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Aujourd'hui le PDF est régénéré à la demande avec les informations actuelles de emetteur.json : une facture ancienne changerait si votre adresse change. Archiver le PDF émis.

## Règles métier à respecter

### RM-01 — Modèle unique
Origine : **Demandé**.
Toute facture suit le même modèle : bandeau « FACTURE » et numéro ; date et émetteur à gauche ; encadré client à droite ; tableau Désignation / Quantité / Prix unitaire / Total (MAD) d'au moins 7 lignes ; « Total net à payer » ; montant en lettres ; mode de règlement ; signature ; pied de page légal.

### RM-14 — Modification et suppression
Origine : **Comportement actuel** (Q1).
Toute facture peut être modifiée ou supprimée, déclarée ou non. La suppression demande une confirmation.

### RM-16 — PDF régénéré
Origine : **Comportement actuel** ; correction prévue (FP-51).
Le PDF n'est pas conservé : il est reconstruit à chaque ouverture avec les informations actuelles de l'émetteur. Une ancienne facture peut donc changer.

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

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

### CO-05 — Génération du PDF

`facture-pdf.ts` dessine la page A4 avec des coordonnées fixes et les polices standard Helvetica et Times. Le pied de page est ancré en bas. La hauteur des lignes s'adapte à la désignation.

Limites connues : aucune protection si le tableau devient assez haut pour atteindre la signature ou le pied de page (ticket FP-39) ; les caractères non latins ne s'impriment pas (FP-52).

### CO-07 — Données locales et configuration

`data/` contient la base, `emetteur.json` et `signature.png` (relus à chaque PDF). Variables : `PORT`, `HOST`, `DATA_DIR`, `DATABASE_FILE`. Modèle à copier : `emetteur.example.json`.

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

## Fichiers concernés

- src/factures/factures.service.ts
- src/factures/factures.controller.ts
- src/database/migrations/
- test/

## Critères d'acceptation

- Le PDF émis est conservé dans DATA_DIR et resservi à l'identique.
- Modifier l'émetteur ne change pas les factures déjà émises.
- Le comportement après modification d'une facture suit la décision prise ci-dessous.

## Preuves à fournir

- Test : deux téléchargements identiques malgré un changement de emetteur.json.

## Hors périmètre

- Signature électronique.

## Questions à trancher avant de commencer

- À quel moment figer : à la création ou à la déclaration ?
- Une facture figée peut-elle encore être modifiée (voir Q1) ?

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-51`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
