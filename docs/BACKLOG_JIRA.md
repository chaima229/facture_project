# Backlog Jira : cycle SDLC assisté par IA

Application de suivi des factures (NestJS + React/Vite). Backlog organisé par phase du cycle de vie du logiciel ; à chaque phase, l'IA assiste et une personne valide.

**Avancement : 21 tâches terminées sur 39.**

Le fichier [`jira-backlog.csv`](jira-backlog.csv) contient les mêmes éléments, importables dans Jira (*Paramètres du système → Importer des données externes → Fichier CSV*, projet de type « géré par l'entreprise » ou « géré par l'équipe »). Colonnes à mapper : *Issue Id* → ID de ticket, *Parent* → Parent (ou Epic Link), *Epic Name* → Nom de l'epic, les deux colonnes *Labels* → Étiquettes.

## Règles du cycle assisté par IA

1. **Une tâche = un ticket = une branche = une pull request.** Le ticket contient des critères d'acceptation vérifiables : c'est ce que l'IA reçoit comme consigne.
2. **L'IA propose, une personne décide** : choix métier, sécurité, accès et secrets restent humains.
3. **Pas de tâche « terminée » sans preuve** : tests qui passent, ou vérification manuelle décrite dans la pull request.
4. **Revue avant merge** : revue IA du diff (bugs, sécurité), puis revue humaine (voir 5.6).
5. **La CI est le garde-fou** : lint, tests et build à chaque pull request (voir 6.2).

## E1 — Planification et exigences

*Rôle de l'IA : L'IA aide à reformuler le besoin en user stories avec critères d'acceptation et à repérer les cas limites oubliés ; les décisions métier restent humaines.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **1.1** Recueillir et formaliser le besoin | High | Suivre chaque facture (déclarée ou non), rassembler les factures par trimestre, ajouter une facture avec son statut. Critère d'acceptation : le besoin est écrit en user stories dans le README. |
| ✅ | **1.2** Définir le périmètre du MVP et le hors-périmètre | Medium | MVP : saisie, statut déclarée / non déclarée, vue par trimestre, filtres. Hors MVP : authentification, pièces jointes, export, achat/vente (voir E7). |
| ✅ | **1.3** Choisir la stack et le stockage des données | Medium | NestJS + React/Vite (demandé) ; SQLite via TypeORM : un fichier, aucune base à installer, migration possible vers PostgreSQL. |
| ⬜ | **1.4** Valider les règles fiscales avec le comptable | High | Questions ouvertes : le trimestre se calcule-t-il sur la date de facture (choix actuel) ou la date de déclaration ? Taux de TVA à proposer ? Devise (MAD par défaut) ? Critère d'acceptation : réponses écrites, règles du code ajustées si besoin. |

## E2 — Conception

*Rôle de l'IA : L'IA propose le modèle de données, le contrat d'API et les compromis techniques ; ils sont relus et validés avant d'écrire du code.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **2.1** Modéliser les données de facture | High | Table factures : numéro, tiers, date, montant HT, taux TVA, TTC, statut, date de déclaration, notes. Montants en centimes, dates AAAA-MM-JJ, unicité (numéro + tiers, casse ignorée). |
| ✅ | **2.2** Définir le contrat de l'API REST | High | Routes /api/factures (liste filtrée, résumé trimestriel, CRUD, changement de statut), codes 400 / 404 / 409. Documenté dans le README. |
| ✅ | **2.3** Concevoir l'écran principal | Medium | Cartes T1 à T4 cliquables, liste filtrable, formulaire d'ajout avec TTC en direct, badge de statut cliquable. |
| ✅ | **2.4** Décider de la stratégie de migrations de base | Medium | Pas de synchronize (risque de perte de données) : schéma créé par migration TypeORM au démarrage ; toute évolution = nouvelle migration. |

## E3 — Développement backend (NestJS)

*Rôle de l'IA : L'IA génère le code à partir des critères d'acceptation, avec des tests écrits en même temps ; chaque changement est relu par un humain.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **3.1** Initialiser le projet NestJS | High | Projet NestJS 12 (ESM, Vitest). npm 11 plante sur les dépendances « peer » : .npmrc avec legacy-peer-deps. Module de télémétrie du scaffold retiré. |
| ✅ | **3.2** Créer l'entité Facture et la migration initiale | High | Entité TypeORM + migration SQL (contrainte d'unicité, CHECK sur le statut, index sur la date). |
| ✅ | **3.3** CRUD des factures avec validation | High | Validation class-validator (montants à 2 décimales, vraie date, champs inconnus refusés). Mise à jour par UPDATE ciblé, pas par lecture puis save(). |
| ✅ | **3.4** Filtrer par année, trimestre, statut et recherche | High | GET /api/factures?annee=&trimestre=&statut=&q= ; recherche insensible à la casse sur numéro et tiers ; trimestre exige annee. |
| ✅ | **3.5** Résumé trimestriel déclarées / non déclarées | High | GET /api/factures/resume?annee= : 4 trimestres, nombre et total TTC par statut, calculés sur des centimes entiers. |
| ✅ | **3.6** Basculer le statut déclarée / non déclarée | High | PATCH /api/factures/:id/statut ; la date de déclaration est posée (aujourd'hui par défaut) puis effacée au retour en non déclarée. |
| ✅ | **3.7** Refuser les doublons (numéro + tiers) | Medium | Violation de la contrainte d'unicité traduite en 409, sans vérification préalable (évite la course entre deux requêtes). |

## E4 — Développement frontend (React + Vite)

*Rôle de l'IA : L'IA génère les composants et le CSS ; l'interface est vérifiée à la main dans un navigateur, ce que l'IA ne remplace pas.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **4.1** Initialiser React + Vite + TypeScript | High | Projet Vite 8 / React ; proxy /api vers 127.0.0.1:3000 (et non localhost, qui peut se résoudre en IPv6). |
| ✅ | **4.2** Cartes de résumé par trimestre | High | Quatre cartes T1 à T4 avec nombre et total TTC déclarés / non déclarés ; clic pour filtrer ; contour d'alerte s'il reste des factures non déclarées. |
| ✅ | **4.3** Formulaire d'ajout et de modification | High | Champs de la facture, TTC calculé en direct, statut avec date de déclaration, erreurs de l'API affichées (dont le doublon 409). |
| ✅ | **4.4** Tableau des factures avec statut cliquable | High | Liste triée par date, badge Déclarée / Non déclarée qui bascule le statut, modifier, supprimer avec confirmation. |
| ✅ | **4.5** Filtres : année, statut, recherche | Medium | Navigation par année, segment Toutes / Non déclarées / Déclarées, recherche avec temporisation. |
| ⬜ | **4.6** Vérifier l'interface dans un navigateur | Highest | À FAIRE : seuls le build TypeScript et l'accès via le proxy ont été vérifiés, pas le rendu. Contrôler le parcours complet, l'affichage mobile, le mode sombre et l'accessibilité clavier. Critère d'acceptation : parcours « ajouter puis déclarer une facture » vérifié, anomalies ouvertes en tickets. |

## E5 — Tests et qualité

*Rôle de l'IA : L'IA écrit et complète les tests, relit le code (revue assistée) et analyse les alertes de sécurité ; la décision de corriger ou d'accepter un risque est humaine.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **5.1** Tests unitaires des calculs | High | Trimestre d'une date, bornes de période, arrondis en centimes, validité des dates (22 tests). |
| ✅ | **5.2** Tests e2e de l'API | High | 9 tests sur base en mémoire : création, doublon 409, validations 400, filtres, résumé, bascule de statut, modification, suppression / 404. |
| ⬜ | **5.3** Tests des composants React | Medium | Vitest + Testing Library : formulaire (TTC en direct, erreurs), tableau (bascule du statut), cartes de résumé. Critère d'acceptation : tests lancés par npm test dans frontend/. |
| ⬜ | **5.4** Test de bout en bout navigateur (Playwright) | Low | Parcours : ajouter une facture, la déclarer, vérifier le résumé du trimestre. |
| ⬜ | **5.5** Traiter les alertes npm audit du backend | Medium | npm audit signale 5 vulnérabilités côté backend (2 faibles, 1 modérée, 2 élevées), probablement dans les outils de développement. Identifier les paquets, corriger ou documenter l'acceptation du risque. |
| ⬜ | **5.6** Instaurer une revue de code assistée par IA avant chaque merge | Medium | Revue IA des diffs (bugs, sécurité, conventions) puis revue humaine ; consignée dans la pull request. |

## E6 — Déploiement et livraison

*Rôle de l'IA : L'IA rédige les workflows CI/CD, le Dockerfile et les scripts de sauvegarde ; les secrets et accès restent gérés par une personne.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ⬜ | **6.1** Pousser le projet sur GitHub | High | Dépôt https://github.com/chaima229/facture_project : initialiser Git, vérifier que la base SQLite n'est pas suivie, premier commit, push sur main. |
| ⬜ | **6.2** Intégration continue GitHub Actions | High | À chaque push et pull request : npm ci, lint, tests unitaires, tests e2e, build du frontend. |
| ⬜ | **6.3** Servir le frontend compilé depuis NestJS | Medium | Un seul processus à lancer en production : NestJS sert frontend/dist et /api. |
| ⬜ | **6.4** Conteneuriser avec Docker | Low | Dockerfile multi-étapes, volume pour le fichier SQLite, documentation du lancement. |
| ⬜ | **6.5** Sauvegarder automatiquement la base SQLite | High | Copie datée du fichier (hors dépôt Git), rotation, test de restauration. Risque principal : perte des factures saisies. |

## E7 — Maintenance et évolutions

*Rôle de l'IA : L'IA aide à trier les évolutions, à mettre à jour les dépendances et à diagnostiquer les anomalies à partir des journaux.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ⬜ | **7.1** Exporter les factures d'un trimestre (CSV / Excel) | High | Bouton d'export par trimestre et par statut, pour préparer la déclaration. Critère d'acceptation : le fichier s'ouvre dans Excel avec les accents et les montants corrects. |
| ⬜ | **7.2** Ajouter une authentification | High | Obligatoire avant d'exposer l'application hors de la machine locale (aujourd'hui l'API n'écoute que sur 127.0.0.1). |
| ⬜ | **7.3** Joindre le PDF ou la photo de la facture | Medium | Téléverser le justificatif, le stocker hors du dépôt Git, l'ouvrir depuis la ligne de la facture. |
| ⬜ | **7.4** Distinguer factures d'achat et de vente | Medium | Champ type sur la facture, filtre et totaux séparés dans le résumé trimestriel (nouvelle migration). |
| ⬜ | **7.5** Rappel avant la fin du trimestre | Low | Signaler les factures non déclarées quand l'échéance de déclaration approche. |
| ⬜ | **7.6** Extraire les champs d'une facture PDF par IA | Low | Pré-remplir le formulaire (numéro, tiers, date, montants) à partir d'un PDF ; l'utilisateur valide toujours avant enregistrement. |
| ⬜ | **7.7** Automatiser la mise à jour des dépendances | Low | Dependabot ou Renovate, avec la CI comme garde-fou. |

## Points à connaître

- L'interface (E4) est écrite et compile, mais son rendu n'a **pas encore été vérifié dans un navigateur** : c'est la tâche 4.6, à faire en premier.
- Les montants sont en MAD par défaut ; le choix de la devise et la règle du trimestre (date de facture) sont à confirmer (1.4).
- Tant que l'authentification (7.2) n'existe pas, l'API n'écoute que sur la machine locale.
