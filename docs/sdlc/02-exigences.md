# 02 — Exigences

Chaque exigence a des critères d'acceptation vérifiables. « Fait » décrit la version locale actuelle.

## Fonctionnelles

### EX-01 — Créer une facture (fait)

En tant que personne qui facture, je saisis la date, le client et les lignes pour obtenir une facture.

- Le numéro suivant est proposé automatiquement.
- Un client déjà facturé voit son ICE et son adresse pré-remplis.
- De 1 à 12 lignes : désignation, quantité, prix unitaire TTC.

### EX-02 — Obtenir le PDF au modèle (fait)

- Le PDF reprend le modèle : titre et numéro, émetteur, client, tableau, total, montant en lettres, mode de règlement, signature, pied de page légal.
- Une facture tient sur une page A4 (vérifié sur un exemple seulement).

### EX-03 — Suivre la liste et le statut (fait)

- La liste montre numéro, date, client, montant et statut.
- Un clic bascule entre « Déclarée » et « Non déclarée ».

### EX-04 — Regrouper par trimestre (fait)

- Pour l'année choisie, chaque trimestre affiche le nombre de factures déclarées et non déclarées.
- Un clic sur un trimestre filtre la liste.

### EX-05 — Corriger ou retirer une facture (fait)

- Modifier tous les champs ; le total est recalculé.
- Supprimer après confirmation.

### EX-06 — Retrouver une facture (fait)

- Filtrer par année, trimestre, statut ; rechercher par numéro ou nom de client.

### EX-07 — Préparer la déclaration (à faire)

- Exporter les factures d'un trimestre dans un fichier ouvrable avec Excel.

### EX-08 — Gérer mes informations sans éditer de fichier (à faire)

- Modifier mes informations et remplacer ma signature depuis l'application.

## Non fonctionnelles

### EX-10 — Confidentialité (fait, à maintenir)

- Aucune donnée de `data/` n'est suivie par Git, copiée dans les tests ou envoyée à un service externe.

### EX-11 — Sécurité (partiel)

- Sans authentification, l'application n'écoute que sur la machine locale.
- Authentification obligatoire avant toute exposition réseau.

### EX-12 — Fiabilité des données (à faire)

- Sauvegarde régulière et restauration testée.
- Une facture émise doit pouvoir être retrouvée à l'identique.

### EX-13 — Qualité (partiel)

- `typecheck`, `lint`, tests unitaires, tests e2e et build passent avant toute livraison.
- Exécution automatique à chaque push (à mettre en place).

### EX-14 — Utilisabilité (fait)

- Interface en français, utilisable sur ordinateur et téléphone, sans défilement horizontal.
