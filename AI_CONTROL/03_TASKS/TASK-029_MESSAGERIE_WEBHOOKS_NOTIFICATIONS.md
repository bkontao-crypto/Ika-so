# TASK-029 — Audit messagerie privée, webhooks et notifications ciblées

Date : 05 décembre 2026  
Branche : `audit/task-029-messaging-webhooks-notifications-rebased-2026-12-05`  
Base : `main` au commit `cc2a01affaecba162f11f6444099732314e730bc`  
Niveau : A — code réversible, tests, documentation, branche et PR ; aucune fusion.

## Autorisation et périmètre
Demande du propriétaire : « Audit avec les messageries privées, les webhooks et les notifications ciblées, en conservant cette décision comme règle métier. » Autorise l'audit et les corrections ciblées dans ces domaines.

Exclusions : aucune fusion, aucun déploiement, aucune migration, aucune modification de production/Neon/Render, aucun secret, aucune opération de purge ou de rétention. La restriction d'accès aux pièces d'identité annonceur reste inchangée.

## Réalisé sur la branche
- Audit des conversations privées, boîte centralisée, routes de notifications et webhooks Meta/paiement.
- Transactions atomiques pour création et écriture des messages ; notifications déclenchées après commit et sans faire échouer un message déjà enregistré.
- Refus 409 en cas de course où un fil personnel serait renvoyé par l'UPSERT de la boîte centrale.
- `Cache-Control: no-store` ajouté aux lectures personnelles des notifications, messages, visites, recherches, préférences, portefeuille et historique des alertes.
- Webhook Meta : retour 503 si la capture en base échoue, afin que Meta puisse relivrer.
- Notifier : résolution correcte des chemins internes de la boîte centralisée dans les e-mails.
- Tests ajoutés/étendus : atomicité des messages, course de routage, liens internes, no-store et relivraison Meta.

## Résultats et limites
- Protections confirmées : accès aux fils par participant, blocage bilatéral, signalement, boîte centralisée réservée aux ADMIN désignés, HMAC Meta, confirmation fournisseur CinetPay/PayDunya, déduplication transactionnelle des paiements.
- Fonctions messagerie encore non établies : pièces jointes, médias, vocaux, réactions, réponses/transfert, recherche/archivage, groupes et présence complète.
- Notifications externes : déclenchement en mémoire sans outbox durable ; quotas notifier locaux au processus, à traiter dans un lot dédié sans migration implicite.
- Web Push n'est pas branché dans le démarrage serveur actuel ; seuls e-mail, SMS et WhatsApp sont injectés comme canaux externes.
- WhatsApp est strictement limité à la décision finale Premium conformément à la décision propriétaire du 21/11 ; le cas `AGENCY_SUBSCRIPTION` est désormais refusé.
- Conservation WhatsApp non décidée dans la livraison du 25/11 : inchangée en attente de cadrage légal.
- CI PR #188 réussie : run #47558824587, job #145795128629, HEAD code `ee6dd671e8836a3cee8b165828012c7688d7f214` ; `npm ci`, `stamp-sw:check`, `npm test` 1005/1005, 0 échec, 0 ignoré. Le commit suivant `eb35faab551c0c59b72e5e44248f793b98774a86` est documentaire uniquement.

## Références
Rapport détaillé : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-029_MESSAGERIE_WEBHOOKS_NOTIFICATIONS.md`  
Suivi principal : `Important/SUIVI.md`
