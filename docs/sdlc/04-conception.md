# 04 — Conception

Décrit l'application telle qu'elle est, et les principes que tout nouveau travail doit suivre.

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

### CO-07 — Données locales et configuration

`data/` contient la base, `emetteur.json` et `signature.png` (relus à chaque PDF). Variables : `PORT`, `HOST`, `DATA_DIR`, `DATABASE_FILE`. Modèle à copier : `emetteur.example.json`.

### CO-08 — Sécurité

Écoute sur `127.0.0.1` par défaut. Pas de télémétrie. Requêtes paramétrées. Tout envoi à un service externe demande un accord explicite. Avant d'héberger : authentification sur toutes les routes `/api`, PDF compris.

### CO-09 — Tests et définition de « terminé »

- Unitaires à côté du code (`*.spec.ts`), e2e dans `test/` avec base en mémoire et `DATA_DIR` temporaire : jamais les vraies données.
- Un ticket est terminé quand : ses critères d'acceptation sont démontrés ; `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:e2e` et `npm run build` passent ; la documentation est à jour ; le résultat a été relu.
- Un changement visible est vérifié dans un navigateur ; un changement du PDF est vérifié sur un rendu en image.

### CO-10 — Livraison et maintenance

- Une tâche = un ticket Jira = une branche = une pull request.
- Commit et push seulement sur demande. Aucun secret ni fichier de `data/` dans le dépôt.
- Statut suivi dans `docs/jira-backlog.csv` puis envoyé à Jira avec `scripts/jira_push.py`.
- Sauvegarde de `data/` avant toute migration sur de vraies factures.
