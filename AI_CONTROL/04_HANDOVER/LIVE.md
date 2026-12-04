# Carte de relais — IKA SÔ

## Mission active — TASK-025 / sauvegardes et restauration PostgreSQL (03/12/2026)
- PR #145 fusionnée : URL PostgreSQL retirées des arguments des outils.
- PR #146 fusionnée : variables PG* retirées des utilitaires non connectés à PostgreSQL.
- PR #147 en brouillon sur la branche `audit/task-025-restore-endpoint-guard-2026-12-03` : renforcement anti-production et isolation des identifiants.
- Corrections : comparaison DNS/IP/port pour bloquer les alias vers le serveur de production ; arrêt sûr si DNS échoue ; URL PostgreSQL gardées hors de l'environnement des processus Python ; variables PG* retirées des inspections et utilitaires ; `DATABASE_URL` retirée dès le début du script de sauvegarde.
- Fichiers : `scripts/backup.sh`, `scripts/restore-check.sh`, tests dédiés, `README.md`, `Important/README.md`.
- Tests : nouveaux cas ajoutés ; CI du HEAD en cours au dernier contrôle. Les exécutions précédentes ont révélé des défauts de quoting et de fixture Python, corrigés dans les commits suivants ; seul le résultat du HEAD final comptera.
- Aucun accès Render/Neon/production, aucun secret réel, aucune sauvegarde/restauration réelle, aucune migration, aucun déploiement. Le propriétaire garde la fusion.
- Prochaine action : contrôler CI du HEAD final, corriger tout échec, puis reprendre l'audit des contrôles de restauration et des flux notifications/newsletters.


## Synchronisation technique — TASK-025 notifications et newsletters (04/12/2026)
- PR #147 est fusionnée dans `main` par le propriétaire : garde de restauration PostgreSQL renforcée contre les alias DNS vers le même endpoint ; cela ne prouve pas qu'un exercice réel de restauration a été exécuté.
- PR #154 (E09 sécurité/audit) et PR #156 (atomicité Trust/modération) restent en brouillon ; PR #156 a une CI réussie sur son HEAD (937 tests, 0 échec, 0 ignoré), mais les tests PostgreSQL réels sur base jetable restent à faire.
- PR #157 propose une réconciliation documentaire et reste en brouillon.
- PR #158 : récupération du verrou newsletter si la lecture des abonnés échoue ; CI réussie, PR en brouillon.
- PR #159 : diffusion collective des notifications et audit regroupés dans une transaction ; CI réussie, PR en brouillon.
- PR #160 : suivi individuel newsletter via migration 121 ; destinataires déjà confirmés `SENT` ignorés lors des reprises ; refus explicites retentables ; états `SENDING/UNKNOWN` mis en quarantaine pour éviter les doublons en cas de réponse fournisseur incertaine. CI en cours au dernier contrôle. Cette PR est empilée sur la branche de la PR #158.
- Aucun envoi réel, aucune migration exécutée sur production, aucun accès Render/Neon, aucune fusion ni aucun déploiement. Les PR et les migrations attendent la validation du propriétaire.
- Prochaine action : attendre la CI de la PR #160, corriger les éventuels échecs, puis auditer l'affichage/traitement des livraisons `UNKNOWN` et les droits d'administration des campagnes.

- Complément PR #160 : endpoint de consultation protégé `GET /staff/owner/newsletters/:id/deliveries`, compteurs uniquement sans adresses ; matrice des routes staff mise à jour. Le premier run CI a révélé un mock de test resté sur l'ancienne requête d'abonnés ; le mock a été corrigé et une nouvelle CI est en cours sur le HEAD actuel.

- PR #160 : CI réussie sur le HEAD `ad2dedbfee296206e710e3e4f53fbbc8a8d42a26` (`npm ci`, `stamp-sw:check`, `npm test`) ; PR brouillon, non fusionnée.
- PR #162 (base PR #160) : correction du plafond newsletter de 500 destinataires ; campagnes traitées par lots successifs, compteurs cumulés, échecs explicites retentables 3 fois maximum, destinataires déjà servis ou incertains exclus des renvois. Test ajouté avec 501 abonnés. CI à contrôler.
- PR #161 (branche distincte, base PR #160) : historique du consentement newsletter, migration 122 et route personnelle ; CI en cours au dernier contrôle.
