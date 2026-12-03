# Prompt — FP-50 : Exporter les factures d'un trimestre (CSV / Excel)

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-50`

- Ticket Jira : FP-50 (backlog 7.1)
- Phase du cycle SDLC : Maintenance et évolutions
- Priorité : High

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Export par trimestre et par statut, pour préparer la déclaration.
Critère d'acceptation : le fichier s'ouvre dans Excel avec les accents corrects.

## Règles métier à respecter

### RM-08 — Totaux
Origine : **Choix par défaut** (Q6).
Total d'une ligne = quantité × prix unitaire, arrondi au centime. Total de la facture = somme des lignes. Les montants sont stockés en centimes entiers.

### RM-10 — Statut
Origine : **Demandé**.
Chaque facture est « Déclarée » ou « Non déclarée ». Par défaut : « Non déclarée ».

### RM-11 — Date de déclaration
Origine : **Choix par défaut**.
Passer à « Déclarée » enregistre la date (aujourd'hui par défaut). Revenir à « Non déclarée » l'efface.

### RM-12 — Trimestre
Origine : **Demandé** (regroupement trimestriel) ; base de calcul par **choix par défaut** (Q4).
Le trimestre d'une facture est celui de sa date de facture.

### RM-13 — Liste des factures
Origine : **Demandé**.
La liste montre au minimum le numéro, le client, le montant et le statut.

## Conception à suivre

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

### CO-06 — Interface

Un écran unique : en-tête (année, « Nouvelle facture »), message après génération avec lien PDF, quatre cartes de trimestre, formulaire en place, liste filtrable. Libellés en français, thème clair ou sombre selon le système, utilisable à 390 px de large.

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

## Fichiers concernés

- src/factures/
- client/src/App.tsx
- client/src/api.ts
- test/factures.e2e-spec.ts

## Critères d'acceptation

- Export du trimestre choisi, avec le filtre de statut : numéro, date, client, ICE, montant, statut, date de déclaration.
- Le fichier s'ouvre dans Excel en français avec accents et montants corrects (UTF-8 avec BOM, séparateur point-virgule).
- Les valeurs commençant par =, +, - ou @ sont neutralisées pour empêcher leur exécution comme formules.

## Preuves à fournir

- Tests e2e sur le contenu du fichier.
- Ouverture vérifiée dans un tableur.

## Hors périmètre

- Télédéclaration.

## Questions à trancher avant de commencer

- CSV suffit-il, ou faut-il un vrai fichier .xlsx ?
- Votre comptable attend-il des colonnes précises ?

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-50`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
