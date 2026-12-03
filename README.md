# Mes factures

Application web qui **génère vos factures en PDF** (modèle fixe, avec vos informations légales et votre signature), numérote automatiquement, et tient la **liste des factures** avec leur statut **déclarée / non déclarée**, regroupées par trimestre.

Architecture **monolithique** : un seul projet, un seul `package.json`, un seul processus. NestJS sert l'API (`/api`) et l'interface React compilée.

- **Serveur** : NestJS 12 + TypeORM + SQLite (un simple fichier, aucune base à installer) + pdfkit
- **Interface** : React + Vite + TypeScript (dossier `client/`)

## Fonctionnalités

- **Nouvelle facture** : numéro automatique (dernier + 1, sur 6 chiffres : `000004`), date, client (nom, ICE, adresse), de 1 à 12 lignes (désignation, quantité, prix unitaire TTC), mode de règlement
- **PDF au modèle** : vos informations, votre signature, le total net à payer et le **montant en lettres** (« Deux mille dirhams TTC ») sont ajoutés automatiquement
- **Liste** : numéro, date, client, montant, statut. Un clic sur le badge bascule entre **Déclarée** et **Non déclarée** (la date de déclaration est enregistrée)
- **Trimestres** : T1 à T4 avec le nombre de factures déclarées et non déclarées ; un clic filtre la liste
- Clients déjà facturés : leur ICE et leur adresse sont pré-remplis
- Modifier, supprimer, rechercher par numéro ou client

Il n'y a **ni HT ni TVA** : les prix saisis sont des prix TTC, repris tels quels. Le trimestre d'une facture est celui de sa date (T1 = janvier–mars, T2 = avril–juin, T3 = juillet–septembre, T4 = octobre–décembre). Les montants sont en MAD.

## Démarrage

Prérequis : Node.js 22 ou plus récent.

```bash
npm install
```

### 1. Vos informations et votre signature (une seule fois)

Elles sont lues dans le dossier `data/`, **exclu de Git** : ICE, RIB, CNIE, téléphone et signature ne doivent jamais être publiés.

```bash
mkdir data
cp emetteur.example.json data/emetteur.json     # puis complétez-le avec vos informations
# copiez votre signature (PNG, fond blanc ou transparent) dans data/signature.png
```

Les deux fichiers sont relus à chaque facture : une modification s'applique sans redémarrer. Sans `signature.png`, la facture est générée sans signature ; sans `emetteur.json`, l'API répond une erreur 503 qui explique quoi faire.

### 2. Lancer l'application

```bash
# Production : un seul processus sert l'interface et l'API -> http://127.0.0.1:3000
npm run build
npm start

# Développement : API (3000) + Vite avec rechargement (5173) -> http://localhost:5173
npm run dev
```

### Configuration (variables d'environnement)

| Variable        | Défaut                 | Rôle                                                                                   |
| --------------- | ---------------------- | -------------------------------------------------------------------------------------- |
| `PORT`          | `3000`                 | Port d'écoute                                                                          |
| `HOST`          | `127.0.0.1`            | Adresse d'écoute. Pas d'authentification pour l'instant : ne pas exposer sur le réseau |
| `DATA_DIR`      | `data`                 | Dossier de `emetteur.json`, `signature.png` et de la base                              |
| `DATABASE_FILE` | `data/factures.sqlite` | Fichier de la base (le dossier est créé au besoin)                                     |

> `.npmrc` contient `legacy-peer-deps=true` : sans lui, `npm install` plante avec npm 11 à cause d'un bug de résolution des dépendances « peer » autour de `vitest`.

### Sauvegarde

Tout ce qui compte est dans `data/` : la base (vos factures), `emetteur.json` et `signature.png`. **Copiez régulièrement ce dossier** (application arrêtée). Le PDF est régénéré à la demande avec les informations actuelles de `emetteur.json` : si votre adresse change, une ancienne facture rouverte affichera la nouvelle.

## API

Préfixe `/api`. Dates au format `AAAA-MM-JJ`, montants en dirhams.

| Méthode  | Route                                      | Rôle                                                                          |
| -------- | ------------------------------------------ | ----------------------------------------------------------------------------- |
| `GET`    | `/factures?annee=&trimestre=&statut=&q=`   | Liste (`trimestre` exige `annee`)                                             |
| `GET`    | `/factures/resume?annee=2026`              | Par trimestre : nombre de factures déclarées et non déclarées                 |
| `GET`    | `/factures/prochain-numero`                | Numéro automatique suivant                                                    |
| `GET`    | `/factures/clients`                        | Clients déjà facturés (nom, ICE, adresse)                                     |
| `GET`    | `/factures/:id`                            | Détail                                                                        |
| `GET`    | `/factures/:id/pdf`                        | PDF de la facture                                                             |
| `POST`   | `/factures`                                | Créer (`dateFacture`, `clientNom`, `lignes`, et `numero?`, `clientIce?`, `clientAdresse?`, `modeReglement?`, `statut?`, `dateDeclaration?`) |
| `PATCH`  | `/factures/:id`                            | Modifier (champs partiels ; le total est recalculé)                           |
| `PATCH`  | `/factures/:id/statut`                     | `{ "statut": "DECLAREE" \| "NON_DECLAREE", "dateDeclaration?" }`              |
| `DELETE` | `/factures/:id`                            | Supprimer (204)                                                               |

Erreurs : `400` données invalides, `404` introuvable, `409` numéro déjà utilisé, `503` `emetteur.json` absent ou invalide (PDF).

## Tests

```bash
npm test            # unitaires : trimestres, montants, dates, montant en lettres
npm run test:e2e    # API et PDF de bout en bout, sur une base en mémoire
npm run typecheck   # serveur + client
npm run lint
```

Les tests n'utilisent jamais vos données : ils créent un `emetteur.json` factice dans un dossier temporaire.

## Structure

```
src/                         serveur NestJS
  factures/                  entité, DTO de validation, service, contrôleur,
                             facture-pdf.ts (mise en page du modèle), lettres.ts (montant en lettres)
  database/migrations/       schéma de la base (les évolutions passent par des migrations)
client/                      interface React (son propre tsconfig)
  src/components/            cartes trimestre, liste, formulaire
test/                        tests e2e
data/                        VOS données (hors Git) : base, emetteur.json, signature.png
emetteur.example.json        modèle de data/emetteur.json
docs/                        backlog Jira (voir ci-dessous)
```

Le build écrit le serveur dans `dist/` et l'interface dans `dist/client/`, que NestJS sert.

## Cycle SDLC assisté par IA

Le contexte, les exigences, les règles métier et la conception sont dans [`docs/sdlc/`](docs/sdlc/README.md). Un prompt est généré pour chaque ticket restant ; **aucun travail ne commence avant votre validation** :

```bash
python scripts/sdlc_prompts.py generer           # (re)génère les prompts
python scripts/sdlc_prompts.py statut            # ce qui reste à valider
python scripts/sdlc_prompts.py valider contexte  # puis exigences, regles, conception, FP-xx
python scripts/sdlc_prompts.py verifier FP-39    # le travail peut-il commencer ?
```

## Backlog et suivi (Jira, espace FP)

Le backlog par phase du cycle de vie (planification, conception, développement, tests, déploiement, maintenance), avec ce qui est fait et ce qui reste à faire, est dans [`docs/BACKLOG_JIRA.md`](docs/BACKLOG_JIRA.md).

Pour créer les tickets dans Jira (jeton d'API à créer sur <https://id.atlassian.com/manage-profile/security/api-tokens>) :

```bash
python scripts/jira_push.py --dry-run   # aperçu, sans connexion
python scripts/jira_push.py             # création dans l'espace FP
```

Le script lit [`docs/jira-backlog.csv`](docs/jira-backlog.csv) et peut être relancé sans créer de doublons.
