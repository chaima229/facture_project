# Cycle SDLC assisté par IA

L'IA rédige et exécute ; **vous décidez et validez**. Aucun travail sur un ticket ne commence sans votre validation.

## La chaîne

```
01 Contexte → 02 Exigences → 03 Règles métier → 04 Conception
                                                     │
                      tickets.json (fiche par ticket) ┤
                                                     ▼
                              prompts générés automatiquement (prompts/)
                                                     │
                                         VOTRE VALIDATION  ← portail
                                                     ▼
                          développement → tests → revue → livraison → maintenance
```

| Phase SDLC | Document | Qui valide |
| --- | --- | --- |
| Planification | [01-contexte.md](01-contexte.md) | vous |
| Analyse | [02-exigences.md](02-exigences.md), [03-regles-metier.md](03-regles-metier.md) | vous |
| Conception, tests, livraison | [04-conception.md](04-conception.md) | vous |
| Développement | [prompts/](prompts/), un par ticket Jira restant | vous, ticket par ticket |

## Comment valider

```bash
python scripts/sdlc_prompts.py statut             # ce qui est validé, à valider ou périmé
python scripts/sdlc_prompts.py valider contexte   # puis exigences, regles, conception
python scripts/sdlc_prompts.py valider FP-39      # le prompt d'un ticket
python scripts/sdlc_prompts.py verifier FP-39     # le travail peut-il commencer ?
```

`valider` pose une question et attend votre réponse au clavier. Les validations sont notées dans `validations.json` (qui, quand, quelle version).

**Une validation vaut pour un contenu précis.** Si un document ou une règle change, la validation devient « périmée » et il faut relire puis valider à nouveau.

## Modifier quelque chose

1. Corrigez la source : un document `0x-*.md` ou la fiche du ticket dans `tickets.json`.
2. Régénérez : `python scripts/sdlc_prompts.py generer`.
3. Relisez et validez.

Ne modifiez pas les fichiers de `prompts/` à la main : la génération les réécrit.

## Limite à connaître

Le portail est une règle de travail, inscrite dans `AGENTS.md` et vérifiable par une commande. Ce n'est pas un verrou technique : rien n'empêche physiquement de modifier le code sans validation. La revue avant merge (ticket FP-42) et l'intégration continue (FP-45) renforceront ce contrôle.
