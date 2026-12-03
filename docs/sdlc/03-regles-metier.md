# 03 — Règles métier

Chaque règle indique son **origine** :

- **Demandé** : vous l'avez demandé explicitement.
- **Choix par défaut** : j'ai tranché à votre place ; à confirmer.
- **Comportement actuel** : c'est ce que fait le code, sans décision de votre part ; à confirmer.

## À trancher avant de valider

| # | Question | Aujourd'hui | Règle |
| --- | --- | --- | --- |
| Q1 | Une facture **déclarée** doit-elle rester modifiable et supprimable ? | oui, sans restriction | RM-14 |
| Q2 | Si vous supprimez la dernière facture, son numéro peut-il être réutilisé ? | oui | RM-05 |
| Q3 | La date doit-elle suivre l'ordre des numéros (la n° 5 pas avant la n° 4) ? | aucun contrôle | RM-15 |
| Q4 | Le trimestre se calcule-t-il sur la date de facture ou la date de déclaration ? | date de facture | RM-12 |
| Q5 | L'ICE et l'adresse du client sont-ils obligatoires ? | facultatifs | RM-06 |
| Q6 | « Ne rien calculer » : confirmez-vous prix TTC, sans HT ni TVA, avec les totaux additionnés ? | oui | RM-07, RM-08 |

Les points légaux (Q1 à Q5) sont à vérifier avec votre comptable (ticket FP-12). Je n'affirme rien sur la réglementation.

## Facture et modèle

### RM-01 — Modèle unique
Origine : **Demandé**.
Toute facture suit le même modèle : bandeau « FACTURE » et numéro ; date et émetteur à gauche ; encadré client à droite ; tableau Désignation / Quantité / Prix unitaire / Total (MAD) d'au moins 7 lignes ; « Total net à payer » ; montant en lettres ; mode de règlement ; signature ; pied de page légal.

### RM-02 — Informations et signature de l'émetteur
Origine : **Demandé**.
Les informations légales et la signature sont ajoutées automatiquement, sans ressaisie. Elles viennent de `data/emetteur.json` et `data/signature.png`. Champs obligatoires : `nomAffiche`, `nomSociete`, `ice`. Sans signature, la facture est générée sans image.

### RM-06 — Contenu d'une facture
Origine : **Choix par défaut** (Q5).
Obligatoires : date réelle, nom du client (200 caractères au plus), 1 à 12 lignes. Chaque ligne : désignation (1 à 200 caractères), quantité de plus de 0 à 1 000, prix unitaire de 0 à 10 000 000, deux décimales au plus. Facultatifs : ICE (50) et adresse (500) du client.

### RM-19 — Mode de règlement
Origine : **Choix par défaut**.
« Virement » par défaut ; texte libre de 50 caractères au plus, avec les suggestions Espèces, Chèque, Carte bancaire.

## Numérotation

### RM-03 — Numéro automatique
Origine : **Demandé**.
Le numéro proposé est le plus grand numéro existant + 1 (1 si la base est vide), affiché sur 6 chiffres : `000004`.

### RM-04 — Unicité
Origine : **Choix par défaut**.
Le numéro proposé reste modifiable (de 1 à 999 999), pour reprendre une numérotation commencée avant l'application. Deux factures ne peuvent pas avoir le même numéro : la seconde est refusée.

### RM-05 — Réutilisation après suppression
Origine : **Comportement actuel** (Q2).
Supprimer la facture de plus grand numéro libère ce numéro, qui sera reproposé. Supprimer une facture intermédiaire laisse un trou.

## Montants

### RM-07 — Prix TTC, sans calcul fiscal
Origine : **Demandé**, interprété (Q6).
Les prix saisis sont TTC. L'application ne calcule ni HT, ni TVA, ni impôt. Devise : MAD.

### RM-08 — Totaux
Origine : **Choix par défaut** (Q6).
Total d'une ligne = quantité × prix unitaire, arrondi au centime. Total de la facture = somme des lignes. Les montants sont stockés en centimes entiers.

### RM-09 — Montant en lettres
Origine : **Demandé** (présent sur le modèle).
« Arrêté la présente facture à la somme de : … dirhams [et … centimes] TTC », en français avec les accords (cent, quatre-vingts, mille, million).

## Déclaration

### RM-10 — Statut
Origine : **Demandé**.
Chaque facture est « Déclarée » ou « Non déclarée ». Par défaut : « Non déclarée ».

### RM-11 — Date de déclaration
Origine : **Choix par défaut**.
Passer à « Déclarée » enregistre la date (aujourd'hui par défaut). Revenir à « Non déclarée » l'efface.

### RM-12 — Trimestre
Origine : **Demandé** (regroupement trimestriel) ; base de calcul par **choix par défaut** (Q4).
Le trimestre d'une facture est celui de sa date de facture.

### RM-13 — Liste des factures
Origine : **Demandé**.
La liste montre au minimum le numéro, le client, le montant et le statut.

## Vie d'une facture

### RM-14 — Modification et suppression
Origine : **Comportement actuel** (Q1).
Toute facture peut être modifiée ou supprimée, déclarée ou non. La suppression demande une confirmation.

### RM-15 — Dates
Origine : **Comportement actuel** (Q3).
La date est libre (passée ou future), sans contrôle par rapport aux autres numéros.

### RM-16 — PDF régénéré
Origine : **Comportement actuel** ; correction prévue (FP-51).
Le PDF n'est pas conservé : il est reconstruit à chaque ouverture avec les informations actuelles de l'émetteur. Une ancienne facture peut donc changer.

## Confidentialité et accès

### RM-17 — Données personnelles
Origine : **Choix par défaut** (sécurité).
Tout ce qui est dans `data/` reste hors Git, hors tests, hors journaux et hors services externes. Aucun jeton ni mot de passe dans le code ou le dépôt.

### RM-18 — Accès
Origine : **Choix par défaut**.
Tant qu'il n'y a pas d'authentification, l'application n'écoute que sur la machine locale.
