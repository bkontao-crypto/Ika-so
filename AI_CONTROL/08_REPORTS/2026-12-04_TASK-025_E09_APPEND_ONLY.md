# TASK-025 — Protection append-only du journal E09

Date : 4 décembre 2026

## Objet
Corriger le constat P1 de l'audit des journaux : la table `ika_moderation_audit` était décrite comme append-only, mais la migration 121 ne protégeait pas la table contre UPDATE, DELETE ou TRUNCATE.

## Correctif préparé
- Nouvelle migration additive : `migrations/121_moderation_audit_append_only.sql`.
- Fonction PostgreSQL `ika_moderation_audit_guard()` qui refuse toute mutation destructive ou modification en levant une exception.
- Trigger ligne : bloque UPDATE et DELETE.
- Trigger instruction : bloque TRUNCATE.
- Les INSERT restent autorisés.
- Retour arrière : `scripts/rollback/121_moderation_audit_append_only_down.sql` retire les deux triggers et la fonction, puis efface la ligne `_migrations` dans une transaction.
- Aucun mécanisme de purge n'est ajouté : aucune exception d'effacement n'est prévue pour E09 dans ce lot.

## Tests ajoutés
`test/moderation-audit-append-only-pg.test.js` :
- vérifie la présence des deux triggers sur la vraie table E09 après migrations ;
- réutilise la fonction SQL réelle sur une table temporaire ;
- vérifie qu'un INSERT est accepté ;
- vérifie que UPDATE, DELETE et TRUNCATE sont refusés ;
- vérifie que la ligne initiale reste intacte après les refus.

Le test utilise exclusivement `DATABASE_URL_TEST` et refuse toute base dont le nom ne contient pas « test ». Il est ignoré lorsque cette variable n'est pas fournie.

## Contrôles et limites
- Le code et le test ont été ajoutés à une branche dédiée, sans modification de `main`.
- La CI de cette nouvelle branche n'est pas encore validée au moment de la rédaction.
- Aucune migration n'a été exécutée sur Render, Neon ou une base réelle.
- Aucune donnée de production n'a été consultée ou modifiée.
- La protection PostgreSQL ne remplace pas la gestion des privilèges du propriétaire de la base : un rôle disposant des droits de propriétaire peut techniquement désactiver des triggers. Les rôles applicatifs ne doivent donc pas être propriétaires de la table ni disposer de droits DDL.

## Suite
Après validation CI : faire relire la migration, puis traiter dans un lot séparé l'atomicité des flux Trust/modération (décision de justificatif, révocation de badge, blacklist, masquage/commentaires et classement des signalements). Aucune fusion automatique.
