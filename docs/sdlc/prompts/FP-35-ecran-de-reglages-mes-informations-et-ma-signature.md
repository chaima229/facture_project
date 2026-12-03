# Prompt — FP-35 : Écran de réglages : mes informations et ma signature

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-35`

- Ticket Jira : FP-35 (backlog 4.7)
- Phase du cycle SDLC : Développement de l'interface (React + Vite)
- Priorité : Medium

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Modifier emetteur.json et envoyer une nouvelle signature depuis l'application, sans éditer de fichier.
Critère d'acceptation : modification visible sur le PDF suivant.

## Règles métier à respecter

### RM-02 — Informations et signature de l'émetteur
Origine : **Demandé**.
Les informations légales et la signature sont ajoutées automatiquement, sans ressaisie. Elles viennent de `data/emetteur.json` et `data/signature.png`. Champs obligatoires : `nomAffiche`, `nomSociete`, `ice`. Sans signature, la facture est générée sans image.

### RM-16 — PDF régénéré
Origine : **Comportement actuel** ; correction prévue (FP-51).
Le PDF n'est pas conservé : il est reconstruit à chaque ouverture avec les informations actuelles de l'émetteur. Une ancienne facture peut donc changer.

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

### RM-18 — Accès
Origine : **Choix par défaut**.
Tant qu'il n'y a pas d'authentification, l'application n'écoute que sur la machine locale.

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

### CO-07 — Données locales et configuration

`data/` contient la base, `emetteur.json` et `signature.png` (relus à chaque PDF). Variables : `PORT`, `HOST`, `DATA_DIR`, `DATABASE_FILE`. Modèle à copier : `emetteur.example.json`.

### CO-08 — Sécurité

Écoute sur `127.0.0.1` par défaut. Pas de télémétrie. Requêtes paramétrées. Tout envoi à un service externe demande un accord explicite. Avant d'héberger : authentification sur toutes les routes `/api`, PDF compris.

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

## Fichiers concernés

- src/factures/emetteur.service.ts
- src/factures/factures.module.ts
- client/src/App.tsx
- client/src/components/
- client/src/api.ts
- test/factures.e2e-spec.ts

## Critères d'acceptation

- Un écran « Mes informations » affiche et enregistre tous les champs de emetteur.json ; nomAffiche, nomSociete et ice restent obligatoires.
- Une nouvelle signature PNG peut être envoyée ; type et taille (1 Mo au plus) sont vérifiés côté serveur.
- Le PDF généré ensuite reflète les changements, sans redémarrage.
- Les fichiers restent dans DATA_DIR ; le nom du fichier envoyé n'influence jamais le chemin d'écriture.

## Preuves à fournir

- Tests e2e avec DATA_DIR temporaire, dont refus d'un fichier non PNG ou trop gros.
- Capture de l'écran et du PDF obtenu.

## Hors périmètre

- Authentification (FP-48).
- Figer les anciennes factures (FP-51).

## Questions à trancher avant de commencer

- Les anciennes factures doivent-elles garder les anciennes informations ? Si oui, traiter FP-51 d'abord.

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-35`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
