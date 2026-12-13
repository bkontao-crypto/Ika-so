# Relais IKA SÔ — 13/12/2026 — TASK-050

- Dépôt : bkontao-crypto/Ika-so.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `task/task-050-publicite-soumission-moderation-2026-12-13`.
- PR #264 : fusionnée dans la branche de test, documentation uniquement.
- PR #263 : fermée sans fusion ; elle ciblait `main`. Aucune intégration TASK-050 vers `main`.
- TASK-025 : arrêtée par instruction explicite du propriétaire ; ne pas reprendre.
- Autorisation C TASK-050 : accord explicite reçu le 13/12/2026 pour migration additive et tests PostgreSQL isolés sur la branche de test seulement.

## Fichiers créés

- `migrations/135_campaign_moderation_workflow.sql`
- `scripts/rollback/135_campaign_moderation_workflow_down.sql`
- `test/campaign-moderation-pg.test.js`
- `scripts/rollback/LISEZ-MOI.md` : ajout du comportement de refus du rollback 135.
- Registre d'autorisation et suivi TASK-050 actualisés.

## Contenu de la migration

Le schéma ajoute des dossiers versionnés de modération pour les campagnes `SPONSORED`, leurs états de soumission/revue/décision/correction/recours, l'échéance de recours calculée à 48 heures, l'obligation d'un second modérateur pour le recours, un index garantissant un seul dossier actif par campagne et un journal d'événements append-only. Le trigger SQL interdit de rattacher ce flux à une campagne non `SPONSORED`.

Aucun état de campagne existant, produit, tarif, commande, paiement ou donnée existante n'est modifié. Les tables restent inertes tant que les services ne les utilisent pas.

Le rollback est transactionnel et refuse de supprimer les tables dès qu'un dossier ou événement existe.

## Tests et limites

Le test crée une base jetable dont le nom inclut `test`, à partir de `DATABASE_URL_TEST`, applique toutes les migrations, vérifie le rollback sur registre vide, le rejeu idempotent, les contraintes, le délai de recours, le second modérateur et l'append-only, puis vérifie que le rollback refuse en présence d'historique.

Le clonage local depuis GitHub n'a pas été possible (résolution DNS GitHub indisponible). Le premier workflow CI a exécuté 1171 tests : 1170 réussis, 1 échec dans le test TASK-050. Le défaut était dans la fixture du test (soumission de doublon sans submitted_by, donc contrainte NOT NULL avant l'index unique attendu) ; les deux insertions négatives ont été corrigées au commit `40c911b6`. Le nouveau workflow doit être vérifié avant de déclarer le lot validé.

## Prochaine action

Ouvrir une PR brouillon ciblant exclusivement `Nouvelle/Conception_de_sponsoring`, lire les contrôles CI sur le SHA de tête, corriger tout échec et poursuivre ensuite le service/API de soumission et de modération.

## Exclusions

Aucune opération Neon/Render/production, aucune migration exécutée en production, aucun paiement réel, aucune activation commerciale, aucun déploiement, aucune fusion par l'agent. Aucun travail sur `main`.
