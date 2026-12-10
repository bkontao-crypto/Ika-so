# TASK-030 — Fiabilisation des notifications externes : outbox, reprises et quotas

> **État actuel au 10/12/2026 : PR #189 fusionnée dans `main` ; CI post-fusion réussie.** Voir l'addendum final. La migration 133 n'a pas été appliquée sur une base réelle.

Date : 05 décembre 2026  
Branche : `feature/task-030-notification-outbox-quotas-2026-12-05`  
Base : `main` au commit `0a466c4a537f3f500950694b9c4bcd63505cf977`  
Niveau : C — migration additive préparée ; fusion et exécution réelle réservées au propriétaire.

## Autorisation et périmètre

Formulation du propriétaire : « J’autorise TASK-030, y compris la préparation de la migration additive de l’outbox et des quotas partagés, sur une branche dédiée. Aucune application en production ni fusion automatique. »

Autorisé : développement sur branche dédiée, migration additive et rollback préparés, tests, documentation, PR et lecture de CI.

Exclusions explicites : aucune fusion, aucun déploiement, aucune application de migration sur une base réelle, aucun accès/changement Neon ou Render, aucun secret, aucun appel réel aux fournisseurs. Les règles de consentement, la confidentialité des messages, WhatsApp réservé à la décision finale Premium, les restrictions d'accès aux pièces d'identité et les règles de rétention restent inchangées.

## Constat de départ

TASK-029 est fusionnée dans `main` (PR #188, commit de fusion `0a466c4a537f3f500950694b9c4bcd63505cf977`). Elle a sécurisé les transactions de messagerie et la gestion des webhooks, mais l'envoi externe restait déclenché en mémoire et les plafonds e-mail/SMS étaient locaux au processus.

## Réalisation préparée sur la branche

- Migration additive `133_notification_outbox_quotas.sql` : file durable, une tâche par notification et canal, états de traitement, tentatives, échéances et verrous de bail multi-instance.
- Rollback `scripts/rollback/133_notification_outbox_quotas_down.sql` : refuse explicitement de supprimer une file ou des quotas contenant des données.
- `notification-outbox.js` : insertion idempotente par identifiant de notification/canal, revendication atomique `FOR UPDATE SKIP LOCKED`, reprise des baux expirés, backoff exponentiel et plafonnement à huit tentatives.
- `notification-quota.js` : plafonds persistants partagés par base PostgreSQL : un e-mail/heure/type/personne et cinq SMS/jour/personne, fenêtres UTC. Une tentative échouée libère sa réservation.
- `notifier.js` : livraison isolée par canal et branchement des quotas persistants ; les préférences et contrôles existants restent la dernière vérification au moment de l'envoi.
- `engagement.js` : l'enregistrement de la notification interne est suivi de l'attente des insertions d'outbox (échecs isolés).
- `server/index.js` : worker démarré au lancement et toutes les dix secondes, protégé contre le chevauchement local ; verrou PostgreSQL pour les instances multiples.
- Tests unitaires ajoutés pour l'atomicité notification/outbox, la déduplication, l'isolation par canal, les reprises, le plafonnement des tentatives et les quotas partagés.

## Garanties et limites

- Le contenu du corps d'un message privé n'est pas copié dans l'outbox ; le notifier continue d'envoyer un texte générique pour MESSAGE.
- Les consentements, numéros confirmés, préférences, disponibilité des fournisseurs et contrôle Premium WhatsApp sont revérifiés au moment de la livraison.
- Livraison « au moins une fois » : une coupure après acceptation par un fournisseur mais avant marquage SENT peut créer un doublon. Les fournisseurs/adaptateurs actuels ne fournissent pas tous une clé d'idempotence commune ; ne pas promettre une livraison exactement une fois.
- Les éléments non éligibles (préférence désactivée, canal absent, quota/solde non disponible) sont marqués SKIPPED et ne sont pas relancés automatiquement.
- Les échecs sont relancés avec délai exponentiel, au plus huit tentatives, puis DEAD. Un écran de supervision et une procédure de rapprochement restent à traiter dans un lot distinct.
- Les lignes d'outbox et les fenêtres de quota ne sont pas purgées automatiquement ; aucune politique de rétention n'est changée par cette tâche.
- Aucun test réel fournisseur ni aucune migration sur une base réelle.

## Vérifications

CI PR #189 : run #47562045638, job #145805309980, HEAD `0fe760f7f4e8eb17fd11c5099edd65e6cab3140a` : `npm ci` réussi ; `npm run stamp-sw:check` réussi ; `npm test` 1014 réussis, 0 échec, 0 ignoré. Run push #47561410968 également réussi.

## Fichiers principaux

- `migrations/133_notification_outbox_quotas.sql`
- `scripts/rollback/133_notification_outbox_quotas_down.sql`
- `server/services/notification-outbox.js`
- `server/services/notification-quota.js`
- `server/lib/notifier.js`
- `server/services/engagement.js`
- `server/index.js`
- `test/notification-outbox.test.js`
- `test/notification-outbox-atomic.test.js`
- `test/notification-quota.test.js`\n- `test/notification-outbox-pg.test.js` (PostgreSQL jetable : migration, atomicité, worker et quotas concurrents)


## Addendum de réconciliation — 10/12/2026

- Correction du statut documentaire : la PR #189 a été fusionnée dans `main` le 05/12/2026 à 20:04:08 UTC ; commit `9fdc92f2d26daa7fd35173ce2b8d6b8804849638`.
- CI post-fusion push #47563199071 (run #4233) : succès.
- Les modifications de code et la migration additive 133 préparée sont donc intégrées au dépôt. Cela ne signifie pas que la migration a été appliquée sur Render/Neon ou une autre base réelle : **aucune exécution réelle n'est constatée**.
- Aucun fournisseur réel, paiement ou notification externe réelle n'a été testé ; aucun déploiement ni changement de production n'est revendiqué.
- La livraison au moins une fois conserve le risque documenté de doublon en cas de coupure après acceptation fournisseur et avant marquage SENT. L'écran de supervision et la procédure de rapprochement des états incertains restent à traiter dans un lot distinct.
