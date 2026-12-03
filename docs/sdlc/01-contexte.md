# 01 — Contexte

## Résumé pour l'IA

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Problème à résoudre

- Produire chaque facture à la main, avec le même modèle, prend du temps et expose aux erreurs de numéro.
- Chaque trimestre, il faut retrouver ce qui a été déclaré et ce qui ne l'a pas été.

## Usage

Une seule personne crée une facture pour un client, l'envoie en PDF, puis la marque déclarée au moment de la déclaration. Usage occasionnel : quelques factures par mois (hypothèse à confirmer).

## Objectifs

1. Créer une facture conforme au modèle en moins d'une minute pour un client déjà connu.
2. Ne jamais produire deux factures avec le même numéro.
3. Voir d'un coup d'œil, par trimestre, les factures déclarées et non déclarées.
4. Ne publier aucune donnée personnelle (identifiants légaux, RIB, signature).

## Périmètre

**Dans le périmètre actuel** : saisie, génération du PDF, numérotation, liste, statut, filtres, trimestres, pré-remplissage des clients connus.

**Prévu plus tard** (tickets Jira restants) : réglages dans l'application, export d'un trimestre, PDF figé, authentification, sauvegarde, envoi par e-mail, devis et avoirs.

**Hors périmètre** : comptabilité, calcul de TVA ou d'impôts, télédéclaration, plusieurs utilisateurs.

## Contraintes

- Node.js 22 ; `npm install` nécessite `legacy-peer-deps` (fichier `.npmrc`).
- Poste Windows ; projet placé dans un dossier OneDrive.
- Pas d'authentification pour l'instant : écoute sur `127.0.0.1` uniquement.
- Aucune télémétrie ni service externe sans accord explicite.

## État actuel (3 décembre 2026)

- La version monolithique avec PDF est développée et testée en local, **pas encore commitée** (ticket FP-44). GitHub contient la première version.
- Tests : unitaires et e2e de l'API ; l'interface a été vérifiée par un scénario navigateur qui n'est pas encore dans le dépôt (FP-40).
- PDF comparé au modèle sur un seul exemple (FP-39).

## Liens

- Dépôt : <https://github.com/chaima229/facture_project>
- Jira : espace `FP` (backlog dans [`../BACKLOG_JIRA.md`](../BACKLOG_JIRA.md))

## Glossaire

| Terme | Sens |
| --- | --- |
| Émetteur | La personne qui facture ; ses informations viennent de `data/emetteur.json` |
| ICE | Identifiant commun de l'entreprise (émetteur et client) |
| IF | Identifiant fiscal |
| Déclarée | La facture a été prise en compte dans une déclaration |
| Trimestre | T1 janvier–mars, T2 avril–juin, T3 juillet–septembre, T4 octobre–décembre |
