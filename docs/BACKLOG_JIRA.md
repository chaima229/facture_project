# Backlog Jira : cycle SDLC assisté par IA

Application monolithique de génération et de suivi de factures (NestJS + React/Vite). Backlog organisé par phase du cycle de vie du logiciel ; à chaque phase, l'IA assiste et une personne valide. Espace Jira : **FP**.

**Avancement : 31 tâches terminées, 1 en cours, 17 à faire (sur 49).**

## Créer les tickets dans Jira avec le script Python

[`scripts/jira_push.py`](../scripts/jira_push.py) crée les 7 epics et les 49 tâches de [`jira-backlog.csv`](jira-backlog.csv) dans l'espace **FP**, avec leur statut. Python 3.10 ou plus récent, rien à installer.

1. Créer un jeton d'API : <https://id.atlassian.com/manage-profile/security/api-tokens>.
2. Aperçu sans connexion : `python scripts/jira_push.py --dry-run`
3. Création : `python scripts/jira_push.py` — le script demande l'adresse du site (`xxx.atlassian.net`), l'e-mail et le jeton (saisie masquée, jamais enregistré), puis une confirmation.

On peut relancer le script : il ne crée pas de doublons, et un statut avancé à la main dans Jira n'est jamais reculé. Pour changer l'avancement, modifier la colonne *Status* du CSV (« To Do », « In Progress », « Done ») puis relancer.

## Autre méthode : import CSV manuel

Le fichier [`jira-backlog.csv`](jira-backlog.csv) contient les mêmes éléments.

1. Jira → *Paramètres du système → Importer des données externes → Fichier CSV*, projet cible **FP**.
2. Mapper : *Issue Id* → ID de ticket, *Issue Type* → Type de ticket, *Summary* → Résumé, *Epic Name* → Nom de l'epic, *Description*, *Priority*, *Status* → Statut, *Parent* → Parent (projet géré par l'équipe) ou *Epic Link* (projet géré par l'entreprise), les deux colonnes *Labels* → Étiquettes. La colonne *Project Key* peut rester non mappée.
3. Mapper les valeurs de statut : « To Do », « In Progress », « Done ».

## Règles du cycle assisté par IA

1. **Une tâche = un ticket = une branche = une pull request.** Le ticket contient des critères d'acceptation vérifiables : c'est ce que l'IA reçoit comme consigne.
2. **L'IA propose, une personne décide** : choix métier, fiscalité, sécurité, accès et secrets restent humains.
3. **Pas de tâche « terminée » sans preuve** : tests qui passent, ou vérification décrite dans la pull request (ex. 4.6 et 5.3).
4. **Revue avant merge** : revue IA du diff (bugs, sécurité), puis revue humaine (voir 5.7).
5. **La CI est le garde-fou** : lint, typecheck, tests et build à chaque pull request (voir 6.3).
6. **Les données personnelles ne quittent jamais la machine** : tout ce qui est dans `data/` reste hors Git (voir 2.4).

## E1 — Planification et exigences  (In Progress)

*Rôle de l'IA : L'IA aide à reformuler le besoin en user stories avec critères d'acceptation et à repérer les cas limites oubliés ; les décisions métier et fiscales restent humaines.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **1.1** Recueillir et formaliser le besoin | High | Générer des factures au modèle de l'utilisateur (PDF), avec ses informations et sa signature fixes et un numéro auto-incrémenté ; tenir la liste des factures (numéro, montant, client) avec le statut déclarée / non déclarée ; regrouper par trimestre. Critère d'acceptation : le besoin est écrit dans le README. |
| ✅ | **1.2** Définir le périmètre du MVP | Medium | MVP : génération du PDF, numéro automatique, liste avec statut, filtre par trimestre. Pas de calcul fiscal : montants TTC, pas de HT ni de TVA. Hors MVP : authentification, export, envoi par e-mail (voir E7). |
| ✅ | **1.3** Choisir une architecture monolithique | High | Un seul projet : NestJS sert l'API et l'interface React compilée. Un seul package.json, un seul build (npm run build), un seul processus (npm start). |
| ✅ | **1.4** Choisir la stack et le stockage | Medium | NestJS 12, React + Vite, SQLite via TypeORM (un fichier, aucune base à installer), pdfkit pour le PDF. |
| ⬜ | **1.5** Valider les règles de facturation avec le comptable | High | Questions ouvertes : le trimestre se calcule-t-il sur la date de facture (choix actuel) ? Mentions légales obligatoires pour un auto-entrepreneur ? Une facture supprimée peut-elle laisser un trou dans la numérotation ? Critère d'acceptation : réponses écrites, règles du code ajustées si besoin. |

## E2 — Conception  (Done)

*Rôle de l'IA : L'IA propose le modèle de données, le contrat d'API et les compromis techniques ; ils sont relus et validés avant d'écrire du code.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **2.1** Reproduire le modèle de facture | High | Bandeau FACTURE et N°, date et émetteur, encadré client, tableau de 7 lignes minimum, total net à payer, montant en lettres, mode de règlement, signature, pied de page avec les informations légales. Page A4 unique. |
| ✅ | **2.2** Modéliser les données | High | Table factures : numéro unique, date, client (nom, ICE, adresse), lignes (désignation, quantité, prix unitaire TTC), total, mode de règlement, statut, date de déclaration. Montants en centimes. |
| ✅ | **2.3** Définir le contrat de l'API REST | High | /api/factures : liste filtrée, résumé par trimestre, prochain numéro, clients connus, CRUD, statut, PDF ; codes 400 / 404 / 409 / 503. Documenté dans le README. |
| ✅ | **2.4** Placer les données personnelles hors de Git | High | ICE, RIB, CNIE, téléphone et signature vivent dans data/ (emetteur.json, signature.png), exclu du dépôt ; emetteur.example.json sert de modèle à copier. |
| ✅ | **2.5** Définir la stratégie de migrations | Medium | Pas de synchronize (risque de perte de données) : schéma créé par migrations TypeORM au démarrage ; l'ancienne table est conservée sous le nom factures_v1. |
| ✅ | **2.6** Concevoir l'écran principal | Medium | Cartes T1 à T4 avec compteurs, liste (N°, date, client, montant, statut, PDF), formulaire de facture à lignes dynamiques. |

## E3 — Développement du serveur (NestJS)  (Done)

*Rôle de l'IA : L'IA génère le code à partir des critères d'acceptation, avec des tests écrits en même temps ; chaque changement est relu par une personne.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **3.1** Initialiser le projet NestJS | High | NestJS 12 (ESM, Vitest). npm 11 plante sur les dépendances « peer » : .npmrc avec legacy-peer-deps. Module de télémétrie du scaffold retiré. |
| ✅ | **3.2** Créer l'entité Facture et les migrations | High | Entité TypeORM, migration initiale puis migration « générateur » (contrainte d'unicité sur le numéro, CHECK sur le statut, index sur la date). |
| ✅ | **3.3** CRUD des factures avec validation | High | Validation class-validator : 1 à 12 lignes, montants à 2 décimales, vraie date, champs inconnus refusés. Mise à jour par UPDATE ciblé, pas par lecture puis save(). |
| ✅ | **3.4** Numérotation automatique séquentielle | High | Numéro omis : dernier + 1, affiché sur 6 chiffres (000004). Numéro explicite accepté. Doublon refusé (409), nouvelle tentative en cas de création simultanée. |
| ✅ | **3.5** Générer le PDF au modèle | High | GET /api/factures/:id/pdf avec pdfkit : mise en page du modèle, signature, pied de page ; tableau qui s'agrandit si désignation longue. |
| ✅ | **3.6** Écrire le montant en lettres en français | Medium | « Deux mille dirhams TTC » ; accords de cent, quatre-vingts, mille, million ; centimes ; 37 cas testés (31 nombres, 6 montants). |
| ✅ | **3.7** Lire l'émetteur et la signature dans data/ | High | emetteur.json et signature.png relus à chaque facture (modification sans redémarrage) ; erreur 503 explicite si le fichier manque. |
| ✅ | **3.8** Liste filtrée, résumé par trimestre et clients connus | High | Filtres année / trimestre / statut / recherche ; résumé : nombre de factures déclarées et non déclarées par trimestre ; clients déjà facturés pour pré-remplir le formulaire. |
| ✅ | **3.9** Basculer le statut déclarée / non déclarée | High | PATCH /api/factures/:id/statut ; la date de déclaration est posée (aujourd'hui par défaut) puis effacée au retour en non déclarée. |
| ✅ | **3.10** Servir l'interface depuis NestJS | High | dist/client servi par le même processus que l'API ; l'API écoute par défaut sur 127.0.0.1 (pas d'authentification). |

## E4 — Développement de l'interface (React + Vite)  (In Progress)

*Rôle de l'IA : L'IA génère les composants et le CSS ; l'interface est ensuite contrôlée dans un vrai navigateur, ce que le typage seul ne remplace pas.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **4.1** Initialiser React + Vite dans le monolithe | High | Client dans client/ avec son tsconfig ; npm run dev lance l'API et Vite ensemble (proxy /api vers 127.0.0.1:3000). |
| ✅ | **4.2** Formulaire de facture | High | Numéro automatique proposé, client avec ICE et adresse pré-remplis s'il est connu, lignes dynamiques (1 à 12), total en direct, mode de règlement, statut et date de déclaration. |
| ✅ | **4.3** Liste des factures | High | N°, date, client, montant, badge de statut cliquable, lien PDF dans un nouvel onglet, modifier, supprimer avec confirmation. |
| ✅ | **4.4** Cartes de résumé par trimestre | Medium | Quatre cartes avec le nombre de factures déclarées et non déclarées ; clic pour filtrer ; contour d'alerte s'il reste des factures non déclarées. |
| ✅ | **4.5** Filtres et recherche | Medium | Navigation par année, segment Toutes / Non déclarées / Déclarées, recherche par numéro ou client avec temporisation. |
| ✅ | **4.6** Vérifier l'interface dans un navigateur | High | Scénario piloté dans Edge : création, numéro automatique, PDF, statut, carte du trimestre, pré-remplissage du client, filtres, modification, suppression, affichage mobile (17 vérifications, aucune erreur de console). Un débordement horizontal sur mobile a été trouvé et corrigé. |
| ⬜ | **4.7** Écran de réglages : mes informations et ma signature | Medium | Modifier emetteur.json et envoyer une nouvelle signature depuis l'application, sans éditer de fichier. Critère d'acceptation : modification visible sur le PDF suivant. |

## E5 — Tests et qualité  (In Progress)

*Rôle de l'IA : L'IA écrit et complète les tests, compare le rendu PDF au modèle et relit le code ; la décision d'accepter un risque est humaine.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **5.1** Tests unitaires | High | Trimestres, périodes, centimes, formats du modèle, validité des dates, montant en lettres (66 tests). |
| ✅ | **5.2** Tests e2e de l'API et du PDF | High | 14 tests sur base en mémoire : numérotation, doublons, validations, filtres, résumé, statut, modification, suppression, clients connus, PDF (%PDF, nom du fichier), 503 sans emetteur.json. |
| ✅ | **5.3** Comparer le rendu PDF au modèle | High | Facture N° 000003 du modèle recréée avec les vraies informations : mise en page conforme (bandeaux, client, tableau, total, montant en lettres, signature, pied de page). |
| ⬜ | **5.4** Vérifier le PDF sur des cas variés | High | À FAIRE : 12 lignes, désignations très longues, adresse client longue, montants à centimes, très gros montants, caractères accentués. Critère d'acceptation : une seule page A4 propre dans chaque cas. |
| ⬜ | **5.5** Automatiser le scénario navigateur dans le dépôt | Medium | Le scénario de 4.6 a été exécuté depuis un script hors du dépôt. Le versionner (Playwright) et le lancer en CI. |
| ⬜ | **5.6** Tests des composants React | Medium | Vitest + Testing Library : formulaire (total en direct, pré-remplissage), tableau (bascule du statut), cartes de résumé. |
| ⬜ | **5.7** Revue de code assistée par IA avant chaque merge | Medium | Revue IA du diff (bugs, sécurité, conventions) puis revue humaine ; consignée dans la pull request. |

## E6 — Déploiement et livraison  (In Progress)

*Rôle de l'IA : L'IA rédige les workflows CI/CD, le Dockerfile et les scripts de sauvegarde ; les secrets, les accès et les données personnelles restent gérés par une personne.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ✅ | **6.1** Pousser la première version sur GitHub | High | Dépôt https://github.com/chaima229/facture_project : version initiale poussée sur main (suivi de montants). |
| 🔄 | **6.2** Commit et push du générateur de factures (monolithe) | High | La refonte (monolithe + PDF) est terminée et vérifiée en local, mais pas encore commitée : il reste le commit et le push. Aucune donnée personnelle n'est dans les fichiers à commiter (data/ est ignoré). |
| ⬜ | **6.3** Intégration continue GitHub Actions | High | À chaque push et pull request : npm ci, lint, typecheck, tests unitaires et e2e, build. |
| ⬜ | **6.4** Sauvegarder data/ automatiquement | High | Copie datée de la base, de emetteur.json et de signature.png hors du dépôt, rotation, test de restauration. Risque principal : perte des factures émises. |
| ⬜ | **6.5** Conteneuriser avec Docker | Low | Dockerfile multi-étapes, volume pour data/, documentation du lancement. |
| ⬜ | **6.6** Ajouter une authentification avant toute exposition réseau | High | Obligatoire avant d'héberger l'application : elle donne accès à vos informations légales et à toutes vos factures (aujourd'hui, écoute sur 127.0.0.1 seulement). |
| ✅ | **6.7** Pousser le backlog dans Jira avec un script Python | High | scripts/jira_push.py crée les epics et les tâches de docs/jira-backlog.csv par l'API REST, applique les statuts et peut être relancé sans doublon. Testé contre un faux Jira puis exécuté sur l'espace FP : 7 epics et 49 tâches créées. |

## E7 — Maintenance et évolutions  (To Do)

*Rôle de l'IA : L'IA aide à trier les évolutions, à mettre à jour les dépendances et à diagnostiquer les anomalies à partir des journaux.*

| | Ticket | Priorité | Détail |
| --- | --- | --- | --- |
| ⬜ | **7.1** Exporter les factures d'un trimestre (CSV / Excel) | High | Export par trimestre et par statut, pour préparer la déclaration. Critère d'acceptation : le fichier s'ouvre dans Excel avec les accents corrects. |
| ⬜ | **7.2** Figer le PDF au moment de l'émission | High | Aujourd'hui le PDF est régénéré à la demande avec les informations actuelles de emetteur.json : une facture ancienne changerait si votre adresse change. Archiver le PDF émis. |
| ⬜ | **7.3** Police Unicode pour les caractères non latins | Medium | Les polices standard du PDF ne gèrent pas l'arabe : prévoir une police embarquée pour les noms et adresses de clients. |
| ⬜ | **7.4** Envoyer la facture par e-mail | Low | Bouton d'envoi du PDF au client depuis la liste. |
| ⬜ | **7.5** Autres documents : devis et avoirs | Low | Réutiliser le modèle pour des devis et des avoirs, avec leur propre numérotation. |
| ⬜ | **7.6** Extraire les champs d'une facture reçue par IA | Low | Pré-remplir une facture à partir d'un PDF ou d'une photo ; l'utilisateur valide toujours avant enregistrement. |
| ⬜ | **7.7** Automatiser la mise à jour des dépendances | Low | Dependabot ou Renovate, avec la CI comme garde-fou. |

## Points à connaître

- Le PDF a été comparé au modèle sur **une** facture (celle du N° 000003) ; les cas limites (12 lignes, textes très longs) restent à vérifier : tâche 5.4.
- La refonte (monolithe + générateur PDF) n'est pas encore commitée ni poussée : tâche 6.2.
- Tant que l'authentification (6.6) n'existe pas, l'application n'écoute que sur la machine locale.
- Les montants sont en MAD ; il n'y a ni HT ni TVA (montants TTC saisis tels quels).
