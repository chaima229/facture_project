# Suivi des factures

Application web pour savoir, facture par facture, **si elle a été déclarée ou non**, et pour **rassembler chaque trimestre** les factures déclarées et non déclarées.

- **Backend** : NestJS 12 + TypeORM + SQLite (un simple fichier, aucune base à installer)
- **Frontend** : React + Vite + TypeScript

## Fonctionnalités

- Ajouter une facture (n°, fournisseur / client, date, montant HT, taux de TVA → TTC calculé) et la marquer **déclarée** ou **non déclarée**
- Vue par **trimestre** (T1 à T4) et par année : nombre et total TTC des factures déclarées / non déclarées
- Basculer une facture entre déclarée et non déclarée en un clic (la date de déclaration est enregistrée)
- Filtrer par trimestre, par statut, rechercher par n° ou par nom
- Modifier et supprimer une facture ; les doublons (même n° pour le même fournisseur / client) sont refusés

Le trimestre d'une facture est celui de sa **date de facture** (T1 = janvier–mars, T2 = avril–juin, T3 = juillet–septembre, T4 = octobre–décembre). Les montants sont affichés en MAD (voir `frontend/src/format.ts` pour changer la devise).

## Démarrage

Prérequis : Node.js 22 ou plus récent.

```bash
# 1. Backend (http://127.0.0.1:3000)
cd backend
npm install
npm run start:dev

# 2. Frontend (http://localhost:5173), dans un second terminal
cd frontend
npm install
npm run dev
```

Ouvrir http://localhost:5173. En développement, Vite redirige `/api` vers le backend.

> Le backend contient un fichier `backend/.npmrc` (`legacy-peer-deps=true`) : sans lui, `npm install` plante avec npm 11 à cause d'un bug de résolution des dépendances « peer » autour de `vitest`.

### Configuration du backend (variables d'environnement)

| Variable        | Défaut                  | Rôle                                                             |
| --------------- | ----------------------- | ---------------------------------------------------------------- |
| `PORT`          | `3000`                  | Port d'écoute                                                    |
| `HOST`          | `127.0.0.1`             | Adresse d'écoute. Il n'y a pas encore d'authentification : ne pas exposer sur le réseau |
| `DATABASE_FILE` | `data/factures.sqlite`  | Fichier de la base (le dossier est créé au besoin)               |

Le fichier de base contient vos factures : il est exclu de Git (`.gitignore`). **Pensez à le sauvegarder** (copie du fichier, backend arrêté).

## API

Préfixe `/api`. Dates au format `AAAA-MM-JJ`, montants en nombre décimal.

| Méthode  | Route                             | Rôle                                                              |
| -------- | --------------------------------- | ----------------------------------------------------------------- |
| `GET`    | `/factures?annee=&trimestre=&statut=&q=` | Liste (`trimestre` exige `annee`) |
| `GET`    | `/factures/resume?annee=2026`     | Par trimestre : nombre et total TTC déclarées / non déclarées     |
| `GET`    | `/factures/:id`                   | Détail                                                            |
| `POST`   | `/factures`                       | Créer (`numero`, `tiers`, `dateFacture`, `montantHT`, `tauxTVA`, `statut?`, `dateDeclaration?`, `notes?`) |
| `PATCH`  | `/factures/:id`                   | Modifier (champs partiels ; le TTC est recalculé)                 |
| `PATCH`  | `/factures/:id/statut`            | `{ "statut": "DECLAREE" \| "NON_DECLAREE", "dateDeclaration?" }`  |
| `DELETE` | `/factures/:id`                   | Supprimer (204)                                                   |

Erreurs : `400` données invalides, `404` facture introuvable, `409` doublon.

## Tests

```bash
cd backend
npm test            # tests unitaires (calculs de trimestre, montants, dates)
npm run test:e2e    # tests de l'API de bout en bout, sur une base en mémoire
npm run lint

cd ../frontend
npm run build       # vérification des types + build
```

## Structure

```
backend/
  src/factures/            entité, DTO de validation, service, contrôleur
  src/database/migrations/ création du schéma (les évolutions passent par des migrations)
  test/                    tests e2e
frontend/
  src/components/          résumé par trimestre, tableau, formulaire
  src/api.ts               client de l'API
docs/
  BACKLOG_JIRA.md          backlog organisé par phase du cycle SDLC assisté par IA
  jira-backlog.csv         même backlog, importable dans Jira
```

## Backlog et suivi

Le backlog complet, par phase du cycle de vie (planification, conception, développement, tests, déploiement, maintenance), est dans [`docs/BACKLOG_JIRA.md`](docs/BACKLOG_JIRA.md). Le fichier [`docs/jira-backlog.csv`](docs/jira-backlog.csv) s'importe dans Jira (*Paramètres du système → Importer des données externes → Fichier CSV*).
