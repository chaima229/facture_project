# Prompt — FP-47 : Conteneuriser avec Docker

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-47`

- Ticket Jira : FP-47 (backlog 6.5)
- Phase du cycle SDLC : Déploiement et livraison
- Priorité : Low

## Rôle

Tu es développeur sur ce projet. Tu réalises ce seul ticket.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Dockerfile multi-étapes, volume pour data/, documentation du lancement.

## Règles métier à respecter

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

### RM-18 — Accès
Origine : **Choix par défaut**.
Tant qu'il n'y a pas d'authentification, l'application n'écoute que sur la machine locale.

## Conception à suivre

### CO-01 — Architecture monolithique

Un seul projet, un seul `package.json`, un seul processus.

```mermaid
flowchart LR
  N[Navigateur] -->|/| S[NestJS]
  N -->|/api| S
  S -->|fichiers statiques| C[dist/client : React]
  S --> DB[(data/factures.sqlite)]
  S --> E[data/emetteur.json + signature.png]
  S --> P[PDF pdfkit]
```

Pourquoi : une seule personne l'utilise ; un déploiement et une sauvegarde simples. Pas de microservices, pas de serveur de base de données séparé.

En développement (`npm run dev`), Vite sert l'interface sur le port 5173 et redirige `/api` vers NestJS (3000).

### CO-07 — Données locales et configuration

`data/` contient la base, `emetteur.json` et `signature.png` (relus à chaque PDF). Variables : `PORT`, `HOST`, `DATA_DIR`, `DATABASE_FILE`. Modèle à copier : `emetteur.example.json`.

### CO-08 — Sécurité

Écoute sur `127.0.0.1` par défaut. Pas de télémétrie. Requêtes paramétrées. Tout envoi à un service externe demande un accord explicite. Avant d'héberger : authentification sur toutes les routes `/api`, PDF compris.

## Fichiers concernés

- Dockerfile (nouveau)
- .dockerignore (nouveau)
- README.md

## Critères d'acceptation

- Image multi-étapes ; data/ monté en volume et jamais copié dans l'image.
- Le port n'est publié que sur 127.0.0.1 de la machine hôte.

## Preuves à fournir

- Construction, démarrage, création d'une facture, redémarrage : la facture est toujours là.

## Hors périmètre

- Hébergement public (demande FP-48).

## Questions à trancher avant de commencer

- Avez-vous réellement besoin de Docker ?

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-47`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
