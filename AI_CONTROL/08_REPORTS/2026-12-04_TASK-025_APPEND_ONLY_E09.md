# TASK-025 — Protection append-only du journal E09

Date : 4 décembre 2026

## Constat initial
La migration 061 créait `ika_moderation_audit` et ses index, mais n'imposait pas au niveau PostgreSQL l'absence de UPDATE, DELETE et TRUNCATE. La mention « Append-only » était donc documentaire et non garantie par le schéma.

## Correctif proposé — PR #153
- Migration additive `132_moderation_audit_append_only.sql`.
- Fonction trigger `ika_moderation_audit_guard()`.
- Trigger ligne : refuse UPDATE et DELETE.
- Trigger instruction : refuse TRUNCATE.
- INSERT demeure autorisé.
- Test PostgreSQL réel `test/moderation-audit-append-only-pg.test.js` : insère une ligne de test, vérifie le refus des trois opérations destructrices et confirme que la ligne n'a pas changé.
- Retour arrière `scripts/rollback/132_moderation_audit_append_only_down.sql` : retire les deux triggers et la fonction, sans supprimer la table ni les données.

## Validation
- PR : https://github.com/bkontao-crypto/Ika-so/pull/153
- Branche : `fix/task-025-moderation-audit-append-only-2026-12-04`.
- Commit courant au premier déclenchement CI : `d9d197a050773d1b768b1b744359d5e10f0c518b`.
- Workflow pull_request #3338 (run ID 47354050154) : en cours au moment de la rédaction.
- Le test PostgreSQL est protégé : il exige `DATABASE_URL_TEST` et refuse toute base dont le nom ne contient pas « test ».
- Aucun accès à Render/Neon/production ; aucune migration appliquée sur une base réelle ; aucun merge ni déploiement.
- PR laissée en brouillon. Le résultat du workflow sur le HEAD final doit être contrôlé avant toute déclaration de réussite.

## Suite
Après validation de ce lot, poursuivre avec l'atomicité des actions Trust et modération : mutation + audit dans une même transaction, vérification des lignes affectées et tests de rollback en cas d'échec d'audit.
