# Prompt — FP-48 : Ajouter une authentification avant toute exposition réseau

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-48`

- Ticket Jira : FP-48 (backlog 6.6)
- Phase du cycle SDLC : Déploiement et livraison
- Priorité : High

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Obligatoire avant d'héberger l'application : elle donne accès à vos informations légales et à toutes vos factures (aujourd'hui, écoute sur 127.0.0.1 seulement).

## Règles métier à respecter

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

### RM-18 — Accès
Origine : **Choix par défaut**.
Tant qu'il n'y a pas d'authentification, l'application n'écoute que sur la machine locale.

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

### CO-08 — Sécurité

Écoute sur `127.0.0.1` par défaut. Pas de télémétrie. Requêtes paramétrées. Tout envoi à un service externe demande un accord explicite. Avant d'héberger : authentification sur toutes les routes `/api`, PDF compris.

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

## Fichiers concernés

- src/
- client/src/
- src/database/migrations/
- test/

## Critères d'acceptation

- Toutes les routes /api, PDF compris, répondent 401 sans session.
- Mot de passe stocké haché ; cookie de session HttpOnly et SameSite ; essais limités.
- Vérifier d'abord le paquet officiel @nestjs/authentication (voir AGENTS.md).
- Aucun mot de passe dans le code, le dépôt ou les journaux.

## Preuves à fournir

- Tests e2e : accès refusé, connexion, déconnexion, limitation des essais.

## Hors périmètre

- Plusieurs utilisateurs et rôles.

## Questions à trancher avant de commencer

- Un seul mot de passe suffit-il, ou voulez-vous une double authentification ?
- Où comptez-vous héberger l'application ?

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-48`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
