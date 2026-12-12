# Documentation du dépôt

Ce dossier regroupe la documentation de projet. La racine ne garde que les documents de
référence lus en premier (`README.md`, `AGENTS.md`, `CLAUDE.md`, `ARCHITECTURE_TECHNIQUE.md`,
`ARCHITECTURE_MONETISATION.md`, `CAHIER_DES_CHARGES.md`, `SUIVI_EXECUTION.md`,
`ETAT_REPRISE_AGENT.md`, `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md`).

## Où trouver quoi

| Dossier | Contenu |
|---|---|
| `docs/` (racine) | Documentation métier et technique par domaine : commissions, portefeuilles, retraits, journal financier, expirations, design system, juridique, phases. |
| `docs/suivi/` | Fiches de suivi et d'état déplacées de la racine (F-3 de l'audit) : audit du système économique, cahier d'ordonnance technique, état de reprise « tableaux », fiche de correction des annonces expirées, résultat de test du 06/12/2026, pack AI CONTROL. |
| `docs/maquettes/` | Captures d'écran de référence (partenaires : administration clair/sombre, mobile). |
| `docs/audit/` | Rapports d'audit. |
| `AI_CONTROL/` | Règles de travail des agents, fiches de tâches, décisions, rapports. |
| `Dossier_Suivi/` | Index de reprise et fiches de suivi historiques. |
| `migrations/` | Migrations SQL ; voir `migrations/README.md` pour la convention et le saut 125 → 131. |

## Règle de rangement

Un nouveau document de suivi va dans `docs/suivi/`, une capture dans `docs/maquettes/`.
La racine reste réservée aux documents de référence listés ci-dessus. Les fichiers déplacés
le 2026-12-12 (F-3 de l'audit) sont retrouvés par leur nouveau chemin ; les renvois internes
ont été mis à jour.
