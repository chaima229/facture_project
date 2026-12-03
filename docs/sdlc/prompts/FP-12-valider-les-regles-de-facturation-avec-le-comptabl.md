# Prompt — FP-12 : Valider les règles de facturation avec le comptable

> Généré automatiquement par `scripts/sdlc_prompts.py` : ne pas modifier à la main.
> **À valider avant tout travail** : `python scripts/sdlc_prompts.py valider FP-12`

- Ticket Jira : FP-12 (backlog 1.5)
- Phase du cycle SDLC : Planification et exigences
- Priorité : High

## Rôle

Tu prépares une décision humaine. Tu ne décides pas et tu ne modifies pas le code.

## Contexte du projet

Application personnelle d'une personne en auto-entrepreneur au Maroc, qui **génère ses factures en PDF** selon un modèle fixe (ses informations légales et sa signature sont ajoutées automatiquement), les **numérote automatiquement**, tient leur **liste** et note pour chacune si elle est **déclarée ou non**, avec un regroupement **par trimestre**. Un seul compte utilisateur, sur une machine personnelle. Architecture **monolithique** : NestJS (ESM) sert l'API et l'interface React + Vite compilée ; SQLite via TypeORM ; PDF avec pdfkit. Interface, messages, commentaires de code et documentation en **français**. Montants en MAD, saisis TTC, sans calcul de HT ni de TVA. Les données personnelles restent dans `data/`, hors Git.

## Objectif

Questions ouvertes : le trimestre se calcule-t-il sur la date de facture (choix actuel) ? Mentions légales obligatoires pour un auto-entrepreneur ? Une facture supprimée peut-elle laisser un trou dans la numérotation ?
Critère d'acceptation : réponses écrites, règles du code ajustées si besoin.

## Règles métier à respecter

### RM-05 — Réutilisation après suppression
Origine : **Comportement actuel** (Q2).
Supprimer la facture de plus grand numéro libère ce numéro, qui sera reproposé. Supprimer une facture intermédiaire laisse un trou.

### RM-06 — Contenu d'une facture
Origine : **Choix par défaut** (Q5).
Obligatoires : date réelle, nom du client (200 caractères au plus), 1 à 12 lignes. Chaque ligne : désignation (1 à 200 caractères), quantité de plus de 0 à 1 000, prix unitaire de 0 à 10 000 000, deux décimales au plus. Facultatifs : ICE (50) et adresse (500) du client.

### RM-07 — Prix TTC, sans calcul fiscal
Origine : **Demandé**, interprété (Q6).
Les prix saisis sont TTC. L'application ne calcule ni HT, ni TVA, ni impôt. Devise : MAD.

### RM-12 — Trimestre
Origine : **Demandé** (regroupement trimestriel) ; base de calcul par **choix par défaut** (Q4).
Le trimestre d'une facture est celui de sa date de facture.

### RM-14 — Modification et suppression
Origine : **Comportement actuel** (Q1).
Toute facture peut être modifiée ou supprimée, déclarée ou non. La suppression demande une confirmation.

### RM-15 — Dates
Origine : **Comportement actuel** (Q3).
La date est libre (passée ou future), sans contrôle par rapport aux autres numéros.

## Conception à suivre

Aucune en particulier.

## Fichiers concernés

- docs/sdlc/03-regles-metier.md

## Critères d'acceptation

- Un questionnaire court et sans jargon couvre les questions Q1 à Q6 et les mentions obligatoires sur une facture d'auto-entrepreneur.
- Les réponses obtenues sont reportées dans les règles métier, avec leur date et leur source.
- Chaque règle modifiée par une réponse a son ticket de développement.

## Preuves à fournir

- Liste des règles modifiées, avant et après.

## Hors périmètre

- Aucune modification de code.
- Ne pas affirmer de règle fiscale sans source officielle ou réponse du comptable.

## Questions à trancher avant de commencer

Aucune.

## Méthode de travail

1. Lance `python scripts/sdlc_prompts.py verifier FP-12`. Si la commande échoue, arrête-toi et dis pourquoi. Ne lance jamais `valider` toi-même.
2. Si une question ci-dessus est sans réponse, pose-la et attends.
3. Lis `AGENTS.md`, puis les fichiers concernés. Propose un court plan avant de modifier.
4. Reste dans le périmètre. Ne lis ni ne modifie `data/`. Pas de commit ni de push sans demande.
5. Termine par un compte rendu : ce qui a changé, les preuves, ce qui n'a pas été vérifié.
