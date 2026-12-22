## 22/12/2026 — résolution du conflit documentaire après fusion PR #349

- PR #350 est devenue non fusionnable après la fusion de PR #349, qui a modifié `AI_CONTROL/04_HANDOVER/LIVE.md`, `ETAT_REPRISE_AGENT.md` et `SUIVI_EXECUTION.md` en parallèle de la PR documentaire.
- Résolution effectuée sans écraser ces changements : nouvelle branche créée depuis le HEAD d'intégration `a8f3929c414f9895fb522a1022123de821b108e7`, puis réapplication des mises à jour sur les versions les plus récentes des documents.
- PR #349 : fusionnée ; CI push #6305 réussie. PR #348 : fusionnée ; runs push #6278 et #6280 réussis.
- PR #350 reste non fusionnée et non fusionnable ; une PR de remplacement sera soumise pour revue. Aucun merge n'est effectué par l'agent.

## 22/12/2026 — état des livraisons intégrées

- TASK-051 (#271), TASK-052 (#328), TASK-053 (#332), TASK-016 (#342), TASK-050 (#344) et publicités latérales initiales (#346) sont intégrées ; CI historiques #5406, #6001, #6072, #6193, #6256 et #6260 réussies.
- Aucun code applicatif, aucune migration, donnée, configuration ou opération de production n'est modifié dans la présente réconciliation documentaire.

## 22/12/2026 — résolution du conflit documentaire après fusion PR #349

- PR #350 est devenue non fusionnable après la fusion de PR #349, qui a modifié `AI_CONTROL/04_HANDOVER/LIVE.md`, `ETAT_REPRISE_AGENT.md` et `SUIVI_EXECUTION.md` en parallèle de la PR documentaire.
- La résolution est effectuée sans écraser ces changements : nouvelle branche documentaire créée depuis le HEAD d'intégration `a8f3929c414f9895fb522a1022123de821b108e7`, puis réapplication des mises à jour de suivi sur les versions les plus récentes des documents.
- PR #349 : fusionnée ; CI push #6305 réussie.
- PR #348 : fusionnée ; runs push #6278 et #6280 réussis.
- La PR documentaire initiale #350 reste non fusionnée ; une PR de remplacement sera soumise pour revue. Aucun merge n'est effectué par l'agent.

## 22/12/2026 — état des livraisons intégrées

- TASK-051 (#271), TASK-052 (#328), TASK-053 (#332), TASK-016 (#342), TASK-050 (#344) et publicités latérales initiales (#346) sont intégrées ; leurs CI historiques #5406, #6001, #6072, #6193, #6256 et #6260 sont réussies.
- Aucun code applicatif, aucune migration, donnée, configuration ou opération de production n'est modifié dans la présente réconciliation documentaire.

## Mise à jour — 22/12/2026 — publicités latérales sur toutes les pages, saut de mise en page
- Demande du propriétaire. Branche `fix/pub-laterale-pages-et-saut-2026-12-22`, PR #349 vers `Nouvelle/Conception_de_sponsoring` ; fusion demandée par le propriétaire le 22/12. Déploiement non vérifié.
- Découvrir, Annonceurs, Partenaires, Carte : publicités latérales (« accueil » et « annonces ») en plus des campagnes sponsorisées. Colonne réservée dès le premier affichage (le contenu ne rétrécit plus). Nouveau composant `public/js/components/sidebar-ads.js`. Aucun serveur, base ni migration.
- Tests locaux (PostgreSQL 16 jetable) : 1315/1316 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, publicités retardées : largeur du contenu constante sur les six pages. Recette du propriétaire à faire.

## 10/12/2026 — actualisation du diagnostic CI de la PR documentaire #232

- PR #232 : https://github.com/bkontao-crypto/Ika-so/pull/232 ; ouverte, non fusionnée.
- Ancien HEAD `de56ce6ac69c9a3c4898b9f5cff9564fb89bc64a`, run PR #4934 : échec à `npm run stamp-sw:check`, puis `npm test` ignoré.
- La correction Service Worker est intégrée à `main` par PR #235. CI push #4949 sur `1be86871c10f55ae66ff6fe24f6451d1644c5ed4` : succès, 1 095/1 095 tests, 0 échec, 0 ignoré.
- Le diagnostic historique sur `main` au commit de départ `c72b37e18f7ce2fcc5f89a8e49739837e75c4357` reste conservé ci-dessous comme historique ; il ne décrit plus l'état actuel de `main`.
- La branche #232 doit intégrer `main` sans réécriture destructive ; relancer ensuite la CI complète de la PR. Aucun succès de la CI `main` ne vaut certification de la PR.
- Aucun merge, déploiement ou changement de production.

---

## 10/12/2026 — CI de la PR documentaire #232

- PR #232 : https://github.com/bkontao-crypto/Ika-so/pull/232 ; ouverte, non fusionnée.
- CI push #4931 et CI pull_request #4932 : échec à `npm run stamp-sw:check`.
- Message exact : version dans `public/sw.js` = `ika-so-7b4806cef0`, version attendue = `ika-so-62680582d5`.
- Contrôle indépendant sur `main` au commit de départ `c72b37e18f7ce2fcc5f89a8e49739837e75c4357` : runs #4921/#4922 échouent au même contrôle et avec la même empreinte.
- Conclusion : anomalie préexistante sur la base, non causée par les changements documentaires. Aucun fichier applicatif ou Service Worker modifié pour préserver le périmètre de la PR.
- Action séparée nécessaire : corriger l'empreinte Service Worker dans une tâche applicative autorisée, puis relancer CI ; ne pas mélanger cette correction à la PR documentaire.
- La PR #232 reste ouverte ; aucun merge, déploiement ou changement de production.

---

## 10/12/2026 — Réconciliation des suivis après PR #229

- Base vérifiée : `main` au commit `c72b37e18f7ce2fcc5f89a8e49739837e75c4357`.
- Les PR #220 à #229 ont été vérifiées fermées et fusionnées ; les CI post-fusion #220 à #228 consultées sont réussies.
- TASK-044 : PR #228 fusionnée ; CI #48577540174 réussie (1 095/1 095). Certification mobile réelle non acquise : 360/390/768 px, Shift+Tab/retour focus et lecteur d'écran restent non testés.
- TASK-025 : PR #147/#148 fusionnées ; correction newsletter intégrée. La couverture HTTP exhaustive par rôle reste ouverte.
- TASK-025 portefeuille : PR #164 remplacée par PR #178, fusionnée ; TASK-030 outbox : PR #189 fusionnée. Les migrations 123 et 133 n'ont pas été exécutées sur une base réelle.
- Prochaine priorité : poursuivre TASK-025, en ciblant les routes staff sensibles, les permissions et les tests HTTP par rôle.
- Instruction propriétaire : tests visuels reportés. Aucune recette visuelle/mobile à reprendre pour le moment.
- Aucun changement de code applicatif, de données, de migration réelle, Render, Neon ou production dans cette réconciliation.

---

## 05/12/2026 — Validation finale TASK-029 après correction WhatsApp Premium-only
- Règle propriétaire vérifiée dans l'historique métier : WhatsApp ne concerne que la décision finale Premium. Correction dans `server/lib/notifier.js` et `server/index.js` ; `AGENCY_SUBSCRIPTION` n'est plus envoyé par WhatsApp. Test de non-envoi ajouté ; le test d'isolation d'erreur vérifie le SMS Premium sans e-mail.
- CI PR #188, workflow pull_request #47558824587, job #145795128629, HEAD code `ee6dd671e8836a3cee8b165828012c7688d7f214` : `npm ci` réussi, `stamp-sw:check` réussi, 1005 tests réussis, 0 échec, 0 ignoré.
- Le commit documentaire suivant `eb35faab551c0c59b72e5e44248f793b98774a86` ne modifie que le backlog.
- PR #188 a ensuite été fusionnée par le propriétaire dans main au commit `0a466c4a537f3f500950694b9c4bcd63505cf977`. Aucun déploiement, aucune migration réelle ni action de production n'est revendiquée.

---

## 05/12/2026 — TASK-029 : messagerie privée, webhooks et notifications ciblées
- Branche de travail issue du main `cc2a01affaecba162f11f6444099732314e730bc`: `audit/task-029-messaging-webhooks-notifications-rebased-2026-12-05`.
- Correctifs : écritures de messages transactionnelles (messagerie privée et boîte centrale), refus de routage central en cas de course, `Cache-Control: no-store` sur les lectures personnelles, réponse 503 à Meta en cas d'échec de persistance, correction des liens e-mail internes.
- Tests PR #188, workflow pull_request #47558131260, job #145792956224, HEAD `9b2655f693f195c18d0ec72405ebf600223101d3`: `npm ci` réussi, `stamp-sw:check` réussi, 1005 tests réussis, 0 échec, 0 ignoré.
- PR #188 fusionnée par le propriétaire dans main au commit `0a466c4a537f3f500950694b9c4bcd63505cf977` ; aucun déploiement ni migration réelle.
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-029_MESSAGERIE_WEBHOOKS_NOTIFICATIONS.md`.
- La restriction des pièces d'identité annonceur reste maintenue ; aucune rétention ni purge modifiée.

---

## 05/12/2026 — TASK-030 : outbox durable et quotas partagés (préparation)
- Autorisation propriétaire niveau C : migration additive préparée uniquement sur branche dédiée ; aucune fusion ni application sur base réelle.
- Migration 133 et rollback prudent ; service outbox par canal, reprise de baux, backoff et limite de huit tentatives ; quotas PostgreSQL partagés (e-mail 1/heure/type/personne, SMS 5/jour/personne).
- Intégration dans notifier, engagement et worker de démarrage ; notification interne et tâches externes écrites dans la même transaction ; payload sans corps des messages privés ; consentement recontrôlé à la livraison.
- Tests ajoutés : `test/notification-outbox.test.js`, `test/notification-outbox-atomic.test.js`, `test/notification-quota.test.js`, `test/notification-outbox-pg.test.js` (PostgreSQL jetable). CI PR #189 run #47561417620 : `npm ci` et `stamp-sw:check` réussis ; `npm test` 1014/1014, 0 échec, 0 ignoré ; le test PostgreSQL jetable confirme migration 133, atomicité, reprises par canal et quotas concurrents (run PR #47562045638).
- Livraison au moins une fois ; doublon possible si une réponse fournisseur est perdue après acceptation. Pas de promesse exactly-once.
- Aucun déploiement, aucune migration appliquée, aucun fournisseur live, aucune fusion ou changement de rétention.
- Branche : `feature/task-030-notification-outbox-quotas-2026-12-05`. Rapport : `AI_CONTROL/08_REPORTS/2026-12-05_TASK-030_OUTBOX_QUOTAS.md`.

# SUIVI D’EXÉCUTION — IKA SÔ

- Version : 1.0 — 27 novembre 2026
- Référence audit : branche `main`, commit `734dd2910da9ccce23112bdc09d960b49512a6c0`
- Portée : état du code et des preuves accessibles dans GitHub ; aucune vérification de production n'est revendiquée ici.

## 1. Légende obligatoire

- **TERMINÉ ET VÉRIFIÉ** : implémentation et vérifications adaptées démontrées par des preuves.
- **RÉALISÉ NON VÉRIFIÉ** : éléments présents, mais parcours complet ou conditions réelles non vérifiés.
- **EN COURS** : travail commencé, éléments incomplets.
- **BLOQUÉ** : dépend d'un prérequis, d'un fournisseur, d'une validation ou d'une décision.
- **À FAIRE** : non identifié comme réalisé ou non commencé.

Ne pas attribuer le statut TERMINÉ ET VÉRIFIÉ à partir d'une simple présence de route, d'écran, de migration ou d'un test isolé.

## 2. État de référence

| Élément | Statut | Preuve / limite |
|---|---|---|
| Suite de tests CI du commit de référence | TERMINÉ ET VÉRIFIÉ | GitHub Actions : 565 réussis, 0 échec, 0 ignoré ; PostgreSQL 16 en service de test |
| Installation CI et contrôle Service Worker | TERMINÉ ET VÉRIFIÉ | Étapes correspondantes du workflow du commit |
| Architecture serveur/API et migrations | TERMINÉ ET VÉRIFIÉ | Inspection du dépôt : Express 5, PostgreSQL, 95 migrations, routes et services |
| Market / annonces | RÉALISÉ NON VÉRIFIÉ | Annonces, recherche, filtres, brouillons, photos, favoris, modération, historique des prix et SEO identifiés ; parcours production non vérifié |
| Durées de publication / expirations d'annonces | RÉALISÉ NON VÉRIFIÉ | Branche `feature/expiration-annonces` (non fusionnée) : migration 097, service, tâche, routes, interfaces ; 21 tests ciblés réussis en local, suite complète et PostgreSQL non exécutés (voir journal) |
| Map | RÉALISÉ NON VÉRIFIÉ | Mapbox et solution de secours identifiés ; couverture, quotas et usage réel à valider |
| Trust / vérification | RÉALISÉ NON VÉRIFIÉ | Justificatifs, demandes, historique et signalements présents ; audit complet des parcours et accès à poursuivre |
| Comptes et profils | RÉALISÉ NON VÉRIFIÉ | E-mail/mot de passe, Google, vérification téléphone et demandes annonceurs identifiés ; Facebook/X et connexion autonome par téléphone non confirmés |
| Réseau communautaire | RÉALISÉ NON VÉRIFIÉ | Publications, réactions, commentaires, abonnés/abonnements identifiés ; recette de bout en bout à poursuivre |
| Messagerie interne | RÉALISÉ NON VÉRIFIÉ | Messages texte, conversations, lecture, blocage et signalement ; pièces jointes et vocaux non identifiés |
| Mes alertes | RÉALISÉ NON VÉRIFIÉ | Programmation, dates, pause, prolongation et notifications identifiées ; boost payant indisponible (« Bientôt disponible ») |
| IKA SÔ Pro / CRM | RÉALISÉ NON VÉRIFIÉ | Leads, pipeline, scoring, équipes et statistiques identifiés ; isolation multi-organisation et parcours complets à valider |
| Owner Center | RÉALISÉ NON VÉRIFIÉ | Gestion et tableaux de bord présents ; recette locale récente documentée dans `Important/SUIVI.md`, production non vérifiée |
| Observatoire du site (`#/observatory`) | RÉALISÉ NON VÉRIFIÉ | Lecture seule, Super Administrateur ; recette locale avec données fictives (voir journal) ; production et gros volumes non vérifiés |
| Superadmin / permissions | RÉALISÉ NON VÉRIFIÉ | Gestion des comptes, permissions, délégations et espaces Superadmin identifiés ; contrôle exhaustif des droits à poursuivre |
| MFA | EN COURS | TOTP, codes de secours et canaux e-mail/SMS selon configuration ; récupération Superadmin à finaliser |
| Premium / paiements | EN COURS | Demandes, décisions, remboursements et socle fournisseur identifiés ; fournisseurs et paiements réels non vérifiés |
| Analytics | EN COURS | Événements et tableaux de bord présents ; identifiants visiteurs/sessions nuls et désaccord sur activation par défaut |
| Dossiers de transactions immobilières (TASK-015) | EN COURS | Règles métier et API fusionnées (PR n°95/#96), correctif PostgreSQL fusionné (PR n°97), interfaces participant et Owner Center en développement sur `feature/task-015-interfaces` ; PR n°98 en brouillon ; corrections de syntaxe, marque, sitemap, analytics et empreinte Service Worker appliquées après les premiers contrôles ; nouvelle CI complète en attente ; migration 112 non déployée, commissions verrouillées |
| IKA SÔ Invest | À FAIRE | Module métier dédié non identifié |
| IKA SÔ Intelligence | À FAIRE | Assistant immobilier IA dédié non identifié |
| Production Render / Neon | BLOQUÉ | Accès aux configurations, secrets et journaux de production non disponible dans cet audit |
| Sauvegarde et restauration de production | BLOQUÉ | Procédures décrites, mais exécution réelle et restauration prouvée non disponibles |

## 3. Anomalies et risques à traiter

| Priorité | Constat | Action attendue |
|---|---|---|
| Critique avant lancement | Fonctionnalités activées par défaut pendant le développement (décision du 27/11/2026) ; consentement à l’inscription sans refus distinct (audit) | Vérifier que chaque fonctionnalité est désactivable ; avant lancement, désactiver ce qui n’est pas autorisé |
| Haute | Récupération MFA Superadmin inachevée | Définir et tester récupération, codes de secours, verrouillage et journalisation |
| Haute | Sauvegardes hors serveur/restauration non prouvées | Exécuter sauvegarde chiffrée et restauration sur base jetable ; consigner les preuves |
| Haute (avant fusion des expirations) | Contrôle Service Worker : des fichiers de `public/` ont changé sans `npm run stamp-sw` ; `server/lib/retention.js` purge encore les annonces expirées/archivées après 12 mois ; branche en retard sur `main` | Fusionner `main` dans la branche ; lancer `npm run stamp-sw` ; décider du sort de `retention.js` (décision du propriétaire) |
| Moyenne | Test de nettoyage `stored_files` : `content_type` au lieu de `mime_type`, erreur absorbée | Corriger le nettoyage et ajouter une assertion garantissant l'absence de fichiers résiduels |
| Moyenne | Documents historiques périmés ou contradictoires | Conserver les historiques, dater les en-têtes et pointer vers les référentiels canoniques |
| Moyenne | Facebook/X et pièces jointes/vocaux de messagerie non confirmés | Confirmer exigences, puis implémenter/tester seulement si validé |
| Moyenne | Visiteurs uniques et sessions indisponibles tant que les identifiants sont nuls | Ne pas afficher ces indicateurs comme réels ; valider juridiquement le dispositif |
| Moyenne | Boost d'alerte non disponible | Garder masqué ou clairement indisponible jusqu'à parcours de paiement complet |

## 4. Tests et vérifications connus

### Vérifiés dans CI au commit de référence
- 565 tests réussis ;
- 0 échec ;
- 0 test ignoré ;
- durée d'environ 42 secondes ;
- installation `npm ci` réussie ;
- contrôle Service Worker réussi ;
- PostgreSQL 16 utilisé pour les tests.

Workflow : [GitHub Actions — exécution 45983243122](https://github.com/bkontao-crypto/Ika-so/actions/runs/45983243122).

### Vérifications locales documentées dans le suivi existant
`Important/SUIVI.md` rapporte notamment :
- recette de l'Owner Center sur environnement local avec Chromium et PostgreSQL ;
- contrôles clair/sombre et responsive sur les écrans concernés ;
- tests de régression 565/565 pour la fusion Owner Center du 27 novembre ;
- tests de régression et contrôles visuels sur les lots de design précédents.

Ces preuves sont des comptes rendus consignés dans le dépôt ; elles ne remplacent pas une recette indépendante de la production.

### Non vérifiés dans le présent audit
- site Render réellement accessible et stable ;
- variables et secrets de production ;
- appels réels SMS, e-mail, WhatsApp, paiements et Mapbox ;
- persistance des fichiers après redémarrage ;
- restauration réelle de sauvegarde ;
- parcours réels sur appareils mobiles ;
- conformité juridique finale et validation APDP.

## 5. Référentiels et historique

- Ordonnance détaillée : `docs/ordonnance/IKA_SO_CAHIER_ORDONNANCE_TRANSFORMATION_AGENT_IA.txt`.
- Ancien suivi détaillé : `Important/SUIVI.md` (historique conservé ; son en-tête doit être harmonisé avec les entrées récentes).
- Architecture Analytics : `Important/ARCHITECTURE_ANALYTICS.md`.
- Exploitation : `docs/exploitation.md`.
- Expirations d'annonces : `docs/EXPIRATIONS_ANNONCES.md` (périmètre, décisions, retour arrière, tests).
- Ancienne fiche de reprise : `Dossier_Suivi/ETAT_REPRISE_AGENT.md`.

Ne pas supprimer les historiques. Les référentiels à la racine deviennent les documents actifs de pilotage.

## 6. Prochaines tâches recommandées

1. **VALIDER** les expirations d'annonces : fusionner `main` dans la branche, lancer `npm run stamp-sw`, `npm test` (CI avec PostgreSQL 16), puis recette locale (voir `docs/EXPIRATIONS_ANNONCES.md` §7), avant toute fusion.
2. **AUDITER** le code Analytics ciblé : variable d'activation, middleware, routes, consentement et tests. Aucun changement avant rapport et autorisation.
3. **CORRIGER** le test de nettoyage des fichiers, après confirmation du schéma exact et sur branche dédiée.
4. **VALIDER** le parcours MFA Superadmin et documenter le mécanisme de récupération.
5. **VALIDER** la sauvegarde chiffrée hors serveur et une restauration sur base jetable.
6. **RECETTER** les parcours prioritaires de bout en bout sur un environnement de préproduction.
7. **PRÉPARER** la vérification Render/Neon avec le propriétaire, sans exposer de secrets dans les documents.

## 7. Journal des mises à jour documentaires

- 5 décembre 2026 : **E6 — PR n°169 en brouillon** (`fix/task-e6-auto-archive-label`, issue de `main`). `server/services/cards.js` transporte `archived_mode` vers `archivedMode` ; `public/js/pages/account.js` distingue `AUTO` (« Archivée automatiquement ») de l'archivage manuel ; test ciblé ajouté. première CI : `npm ci` réussi, `stamp-sw:check` a détecté une empreinte périmée et a donc sauté `npm test` ; empreinte corrigée à `ika-so-7b912900af`, mais aucun nouveau run CI n'a été déclenché par les commits API suivants. Aucun test navigateur/Render, aucune fusion, migration ou modification de base réelle.

- 01 décembre 2026 : TASK-015 — PR n°97 fusionnée (`6478d85c`), workflow GitHub n°1262 réussi ; correctif du nettoyage PostgreSQL déclaré vérifié en bac à sable (20/20 lancements isolés, `npm test` 819/819). Étape 3 autorisée : branche `feature/task-015-interfaces`, écrans participant propriétaire/agence et Owner Center commencés ; tests de contrat et correspondance API ajoutés ; CI de cette branche et recette visuelle en attente. Migration 112 non exécutée ; aucune commission ni opération financière ; accès agence limité aux participants directs tant qu'un rattachement d'équipe n'est pas défini.
- 28 novembre 2026 : **RÉALISÉ, NON VÉRIFIÉ (suite complète, PostgreSQL, navigateur)** — durées de publication et expirations d'annonces, sur la branche `feature/expiration-annonces` (non fusionnée, autorisation de développement donnée par le propriétaire le 28/11). Migration `099_expiration_annonces.sql` (additive ; numéro 096 déjà pris sur `main` par `096_visites_reporter_archive.sql`, tables et colonnes créées non trouvées sur `main`) : `starts_at`, `expired_at`, `archived_at`, `archived_mode`, statut `SCHEDULED`, tables `ika_listing_events` et `ika_expiry_warnings` ; `server/lib/expiry.js`, `server/services/listing-expiry.js`, `server/routes/expirations.js` (montées dans `server/app.js`), tâche chaque minute dans `server/index.js` ; `moderation.js` (début programmé, date de fin conservée) ; `listings.js` (favoris et commentaires refusent une annonce échue) ; interfaces : `public/js/components/expiry-alert.js`, `public/js/pages/account.js`, `public/js/pages/publish.js`, `public/js/app.js`, `public/js/owner/v-expirations.js`, `public/js/owner/main.js`. Tests exécutés en local : `test/expiry-rules.test.js` 10/10 sur le fichier exact ; `test/listing-expiry.test.js` 11/11 sur une copie allégée du service (SQL abrégé, même logique), non rejoué sur le fichier exact. Non exécutés : `npm test` complet, `npm run stamp-sw:check`, migration sur PostgreSQL, parcours navigateur mobile/ordinateur, redémarrage serveur réel. Risques : voir `docs/EXPIRATIONS_ANNONCES.md` §6. `CAHIER_DES_CHARGES.md` et `ARCHITECTURE_TECHNIQUE.md` pas encore mis à jour.
- 27 novembre 2026 : revue finale des quatre référentiels sur la branche `docs/referentiels-projet-ika-so`. Correction de la règle métier des alertes à portée globale lorsque la zone est vide ; clarification du niveau de preuve de l’architecture ; actualisation de la fiche de reprise. Modifications documentaires uniquement. Aucun test applicatif relancé, aucun code métier, migration, base de données ou déploiement modifié.
- 27 novembre 2026 (soir) : **RÉALISÉ, NON VÉRIFIÉ EN PRODUCTION** — refonte de la fiche annonce selon la maquette fournie (galerie mosaïque + signet favori, onglets Détails / Localisation / Galerie, tuiles de caractéristiques, barre fixe « Prix / Programmer une visite »). Fichiers : `public/js/pages/listing.js`, `public/css/fiche-annonce.css` (nouveau), `public/index.html`, `public/sw.js`, `public/js/app.js`. Bouton « Retour » de la maquette volontairement omis (décision du 16/11). Vérifs : `npm test` 540 réussis / 0 échec ; captures Playwright mobile 390 px et bureau 1280 px avec API simulée, aucune erreur JS. Reste : contrôle visuel sur https://ika-so.onrender.com.

- 27 novembre 2026 : fusion de `feature/observatoire` (`f688d9e`) dans `main` (base `3e7a5fa`), sur accord du propriétaire, sans conflit ni migration. Fichiers : `server/services/observatory.js`, `public/js/owner/v-observatory.js`, `public/css/owner-observatory.css`, `test/observatory.test.js`, routes, services, menu, matrice des droits (45 segments). `npm test` : 570 réussis, 0 échec sur le code fusionné ; contrôle Service Worker réussi. Recette Chromium sur la branche (données fictives) : détail dans `Important/SUIVI.md`. Non vérifiés : production, performance sur gros volumes, vrais téléphones. Aucun réglage de collecte modifié. Retour arrière : `git revert -m 1 <commit de fusion>`.

- 27 novembre 2026 : audit de la collecte d’audience (`docs/audit/AUDIT_ANALYTICS_2026-11-27.md`), branche `docs/audit-analytics` depuis `36ac9f8`. Essais HTTP sur base jetable ; aucun code, réglage ou migration modifié ; suite complète : 570/570 réussis. Constat principal : collecte active par défaut. Déclaration du propriétaire sur la conformité juridique ajoutée au cahier des charges.

Décision du 27 novembre 2026 (après audit) : tout reste activé par défaut et désactivable pendant le développement ; désactivation avant lancement de ce qui n’est pas autorisé. Principe 8 réécrit. Documents seuls.

- 27 novembre 2026 : recensement des activations (`docs/audit/RECENSEMENT_ACTIVATIONS_2026-11-27.md`) ; essais d’API sur base jetable, aucun code modifié. Constat : plusieurs fonctions éteintes par défaut ; les coupures « Module CRM / Premium » ne ferment pas les API.

- 28 novembre 2026 : coupures CRM et Premium rendues réelles côté serveur (branche `fix/modules-crm-premium`, depuis `docs/audit-analytics`, non fusionnée). Activées par défaut ; aucune migration ni donnée modifiée. Premium coupé : bloque nouvelles demandes, achats et centre ; conserve historique, factures, retrait, webhook, traitement par l’équipe, droits acquis et dossier d’un client ayant déjà payé. Test `test/modules-coupure.test.js` ; suite 571/571 ; recette navigateur Chromium des deux états. Production non touchée.

- 28 novembre 2026 : fusion de `fix/modules-crm-premium` (`4dbe64f`, documents d’audit inclus) dans `main` (base `aad948f`, refonte de la fiche annonce conservée), sur accord du propriétaire. Conflits : fiche de reprise (réunie) et version du Service Worker (régénérée). Sans migration. Production non vérifiée.

- 28 novembre 2026 : centre des activations (branche `feature/centre-activations`, depuis `main` `8bbaf6f`, non fusionnée). Super Admin seul ; 12 interrupteurs existants repris sans nouvelle règle, ajout d’un bouton pour la collecte d’audience ; historique des changements faits depuis le centre (journal existant) ; aucune migration ; aucune valeur par défaut modifiée. `npm test` 572/572 ; recette Chromium ordinateur et mobile sur base jetable. Production non vérifiée.

- 28 novembre 2026 : fusion de `feature/centre-activations` (`942a4ca`) dans `main` (base `8bbaf6f`), sans conflit, sur accord du propriétaire. Sans migration. Production non vérifiée.

- 28 novembre 2026 : interrupteurs commentaires, avis, messagerie (branche `feature/interrupteurs-communaute`, depuis `main` `50bec85`, non fusionnée). Activés par défaut ; seules la publication et l’envoi sont bloqués côté serveur ; aucune migration ni suppression. Fichiers : `server/lib/modules.js`, `server/routes/index.js`, `server/services/{activations,superadmin-settings}.js`, `public/js/bootstrap-settings.js`, `public/js/components/{module-notice,social}.js`, `public/js/pages/{listing,advertiser,inbox,decouvrir}.js`, `public/css/ika.css`, tests. `npm test` 573/573 et `stamp-sw:check` ; recette Chromium des deux états. Production non vérifiée.

- 28 novembre 2026 : fusion de `feature/interrupteurs-communaute` (`5f8fca2`) dans `main` (base `50bec85`), sans conflit, sur accord du propriétaire. Sans migration. Production non vérifiée.

- 28 novembre 2026 : note `docs/audit/OPTIONS_CONSENTEMENT_2026-11-28.md` (branche `docs/options-consentement`, depuis `main` `eff3d40`). Documents seuls, aucun code modifié. Défaut relevé : « Continuer » et « Continuer avec Google » (même en connexion) remplacent un refus enregistré sur l’appareil. Décision attendue.

- 28 novembre 2026 : corrections de l’audit d’audience, écarts 2 à 7 (branche `fix/corrections-audit`, `main` `2866749` intégré, **non fusionnée**), à la demande « Mettre toutes les corrections proposées ». Fenêtre d’inscription inchangée ; aucune migration ; aucune purge exécutée sur des données réelles. `npm test` 579/579, témoins négatifs, parcours Chromium mobile. Production non vérifiée.

- 28 novembre 2026 : fusion de `fix/corrections-audit` (`e839b4c`) dans `main` (base `2866749`), sans conflit, sur accord du propriétaire. Sans migration ; aucune purge exécutée sur des données réelles. Production non vérifiée.

- 30 novembre 2026 : **TASK-013, documentation seule** (branche `docs/task-013-resync-ordonnance`, depuis `main` `4b081ac`). Tableau « Système économique » remis en accord avec l'historique des PR : TASK-012 étape 2 (PR n°71) passée en fusionnée ; lignes ajoutées pour TASK-012 étapes 1, 3 et 4 (PR n°68, n°72, n°74) ; PR n°64 et n°65 notées sur les étapes 3 et 4 de TASK-011 ; ligne « 5 lots 3 à 6 : À FAIRE » remplacée par les lots 5 et 6 ; ligne « 6 à 7 » séparée. Aucun code, aucune migration, aucun test relancé. Les résultats chiffrés des lignes de TASK-011 viennent du backlog et de ce suivi, non revus par l'agent.

- 1er décembre 2026 : **TASK-014 étape 3 — écrans des retraits, fusionnée et CI vérifiée** (PR n°90, commit de fusion `7d3523a`). Écrans Owner Center « Retraits » et espace apporteur « Mes retraits », formats et branchements ; aucun fichier serveur, aucune migration ni dépendance ajoutée. GitHub Actions après fusion, workflow n°1087 sur le SHA `976659d` : `npm ci` réussi, `npm run stamp-sw:check` réussi, `npm test` 796/796, 0 échec, 0 ignoré. Recette navigateur non exécutée ; aucun déploiement, paiement réel ni changement de production.
- 1er décembre 2026 : **TASK-014 étape 4 — PayDunya PUSH fusionnée** (PR n°92, commit de fusion `496fa62a5bbc87afcc34cba0605f3f83a59833ee`, 05:43 UTC). Migration additive 111, adaptateur, routes, callback authentifié, contrôle de statut serveur, idempotence, écrans Owner Center et suivi apporteur ; Orange Money Mali uniquement en automatique, Wave/Moov manuels. CI finale workflow n°1191 sur le HEAD `bfb20c38062e58f244fcde0acce1e9cadaac7556` : `npm ci`, `stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré. Aucun appel PayDunya, paiement réel, test navigateur, déploiement ou changement de production.

## 8. Règles de mise à jour

À chaque intervention significative :
- ajouter date, périmètre, branche et commit ;
- indiquer fichiers modifiés et migrations éventuelles ;
- inscrire commandes exactes et résultats ;
- séparer réussis, échoués et non exécutés ;
- citer les preuves disponibles ;
- mettre à jour `ETAT_REPRISE_AGENT.md` ;
- ne jamais transformer une hypothèse en fait vérifié.


## Système économique (cahier d'ordonnance v1.0, 28/11/2026)

| Phase | Statut | Preuve / limite |
|---|---|---|
| 0 — Audit | TERMINÉ ET VÉRIFIÉ | `docs/suivi/AUDIT_SYSTEME_ECONOMIQUE.md` ; lecture du code sur `eff3d40` ; `npm test` 544/0/29 ignorés |
| 1 — Architecture (Monetization Manager, configuration OFF, catalogue, écran) | TERMINÉ ET VÉRIFIÉ | `ARCHITECTURE_MONETISATION.md` ; `npm test` 582/582 sur PostgreSQL local ; écran vérifié au navigateur (ordinateur, mobile Pixel 7 sans débordement, clair et sombre, aucune erreur console) |
| 2 — Commandes (statuts §17.2, photographie, paiement, facture, écran) | TERMINÉ ET VÉRIFIÉ (local) | Réunion avec la « première partie » d'un autre agent (PR #23, migration 100 conservée telle quelle) : migration 101, service unique `server/services/orders.js`, statuts alignés sur le §17.2 ; `npm test` 669/669 sur PostgreSQL 16 local (base de test recréée) ; `stamp-sw:check` à jour ; navigateur : commande → paiement d'essai signé → webhook 200 → « Paiement confirmé », facture, mobile sans débordement, aucune erreur console. Non vérifiés : CI GitHub, production, CinetPay/PayDunya réels |
| Catégorie « Propriétaire professionnel » dans les contacts centralisés (décision B) | TERMINÉ ET VÉRIFIÉ (local) | `server/lib/contact-central.js` (clé `PRO_OWNER`, désactivée par défaut), `server/services/contact-central.js` (détection par le rôle affiché, rang après Agence) ; nouveau test d'indépendance de l'interrupteur ; `npm test` 670/670. Écran des contacts centralisés toujours absent (réglage par l'API) |
| 3A — Sponsoring et abonnements activés au paiement | TERMINÉ ET VÉRIFIÉ (local) | `server/services/economy-activators.js` (mise à la une et Premium existants, sans doublon) ; expiration automatique ; catalogue utilisateur `GET /api/orders/catalog/:module` ; `test/activateurs-pg.test.js` ; `npm test` 671/671. Non faits : écran client d'achat, emplacements §6.2, avantages agences §5.2 |
| 3B — Publication payante | TERMINÉ ET VÉRIFIÉ (local) | Branche `feature/publication-payante`, non fusionnée ; migration 102 ; `test/publication-payante-pg.test.js` ; `npm test` 677/677 sur PostgreSQL 16 local ; `stamp-sw:check` à jour ; Chromium : catalogue fermé puis ouvert, conditions obligatoires, achat, webhook d’essai signé, solde, mobile sans débordement, aucune erreur console. Non vérifiés : envoi d’une annonce depuis le formulaire (renvoi vers les formules), achat de mise en avant et d’abonnement au navigateur (couverts par tests serveur), thème sombre, CI GitHub, production, fournisseurs réels |
| 3B (suite) — Nombre d'annonces par formule | TERMINÉ ET VÉRIFIÉ (local) | Branche `feature/annonces-par-formule`, non fusionnée ; migration 103 (`ika_order_items.listings_included`) ; `server/lib/publication-credits.js`, `economy-activators.js`, `orders.js` ; champ « Annonces incluses » du produit (Centre propriétaire) et affichage sur `#/formules` ; `test/annonces-par-formule-{rules,pg}.test.js` ; `npm test` 680/680 sur PostgreSQL 16 local. Navigateur et CI GitHub non exécutés. Décisions du propriétaire du 29/11/2026 : abonnement = annonces en plus du gratuit pendant toute la durée achetée (validé) ; remboursement sans reprise des crédits utilisés (validé) ; autres choix de conception 3B non validés (voir la fiche de reprise). |
| 3B — Correctifs des formules (29/11) | TERMINÉ ET VÉRIFIÉ (local) | Branche `fix/formules-defauts` (depuis `main` `e8f3556`), non fusionnée ; deux défauts reproduits puis corrigés (crédits d'abonnement utilisables après sa fin ; commande impossible à activer envoyée au paiement) ; `test/formules-defauts-pg.test.js` ; `npm test` 700/700 sur PostgreSQL 16 local ; `main` seul : 699/699 ; retour arrière 104 puis réapplication réussis. Non vérifiés : GitHub Actions, navigateur, production |
| Paiements — remboursement confirmé par le fournisseur (29/11) | TERMINÉ ET VÉRIFIÉ (local) | Branche `fix/formules-defauts`, PR #40. Défaut présent sur `main` : le webhook « remboursé » d'une commande répondait 500 (« provider » écrit comme identifiant d'utilisateur), la commande restait payée et le service actif. Corrigé dans `server/services/orders.js` ; étape 10 bis de `test/commandes-pg.test.js` (échoue avant, réussit après) ; `npm test` 700/700 sur PostgreSQL 16 local. Non vérifié : fournisseur réel, production |
| 4 — Apporteurs : serveur sur le socle de `main` (29/11) | TERMINÉ ET VÉRIFIÉ (local) pour le serveur ; interfaces À FAIRE | Branche `feature/apporteurs-serveur` (depuis `fix/formules-defauts`), décision du propriétaire « garder main » ; service, routes, catégorie Partenaire, code à l'inscription, commissions sur résultat vérifiable, contestations, migration 105 ; `test/apporteurs-pg.test.js` (dont commande, paiement d'essai et webhook signé, retours arrière 105 puis 104 et réapplication) ; `npm test` 701/701 sur PostgreSQL 16 local. Non vérifiés : navigateur, production, fournisseur réel |
| 4 — Apporteurs : écrans (étape 4, 29/11) | TERMINÉ ET VÉRIFIÉ (local) | Branche `feature/apporteurs-ecrans` (depuis `main` `47dc675`). Owner Center « Apporteurs d'affaires » (`public/js/owner/v-economy.js` `referralView`) : réglages (validité, règlement versionné), barèmes par activité et pays (activation confirmée), inscriptions (valider/refuser/suspendre/rétablir, motif), commissions (valider/bloquer/annuler/remettre en attente), contestations. Site `#/apporteur` (`public/js/pages/apporteur.js`) : règlement et barème, inscription, saisie d'un code reçu, espace §14.7 (code, lien, compteurs, commissions, prospects sans identité, contestations, historique). Lien `/?ref=CODE` gardé dans le navigateur (`public/js/core/referral-link.js`) et envoyé à l'inscription. Plan du site S48, `PAGE_PATHS`. `npm test` 716/716 ; recette navigateur : inscription → validation → code → lien → inscription du prospect → 1 dossier en cours ; mobile sombre sans débordement ; 0 erreur console. Non vérifiés : production, GitHub Actions |
| 3B (décision) — Un abonnement actif ouvre la publication | RÉALISÉ NON VÉRIFIÉ | Branche `feature/abonnement-ouvre-publication` (PR #34, non fusionnée) ; `server/services/publication-credits.js` (`open` : module ouvert, OU monétisation allumée en général ET `premium_until` en cours ; la coupure générale reste prioritaire) ; `test/publication-abonnement-ouvre.test.js` (5 cas, sans PostgreSQL) ; `ARCHITECTURE_MONETISATION.md` §11. GitHub Actions : 2 checks `test` réussis sur la PR #34 (29/11/2026). Non faits : scénario PostgreSQL de bout en bout (abonné, module fermé, annonce au-delà du quota), navigateur, `npm test` local. |
| 5 lot 1 — Journal financier en ajout seul (29/11) | RÉALISÉ NON VÉRIFIÉ | PR n°49 fusionnée le 29/11 à 20h04 UTC ; migration 106 (`ika_financial_entries`, déclencheur sur `ika_payments`, reprise de l'historique) ; `test/journal-financier-pg.test.js` ; 2 contrôles `test` réussis sur la PR. Application de la 106 en production : non vérifiée (sauvegarde ou branche Neon avant déploiement) |
| 5 lot 2 — Lecture du journal et écran Owner Center (TASK-008, 29/11) | TERMINÉ ET VÉRIFIÉ | PR n°53 (service `server/services/financial-journal.js`, routes `server/routes/economy-journal.js` sous `/api/staff/economy/journal`, `test/journal-lecture-pg.test.js`) et n°54 (écran `public/js/owner/v-journal.js`, `journal-format.js`, menu dans `main.js`, `test/journal-ecran.test.js`), fusionnées à 20h49 et 20h58 UTC ; lecture seule, sans migration ; totaux par devise et par nature (essai ou hors essai). Contrôle `test` de la PR n°54 réussi (déclaré par le propriétaire, non relu par l'agent, nombre de tests non consigné). Vérifié ensuite : `npm test` 730/730 en local, recette navigateur du 2026-11-29 (Claude Code, base jetable PostgreSQL 16, paiements d'essai) : clair, sombre, ordinateur, mobile iPhone 13, état vide, pagination 50 puis 65 sans doublon, filtre devise, réinitialisation, 0 erreur console ; débordement en largeur trouvé et corrigé par TASK-010 (731/731 avec le correctif). Production non vérifiée. Entrée de menu réservée au Superadmin. Voir `docs/JOURNAL_FINANCIER.md` |
| 5 lot 3 — Moteur de répartition, étape 1 : règles pures (TASK-011, 29/11) | TERMINÉ ET VÉRIFIÉ | `server/lib/split-rules.js` (`computeSplit`, `refundSplit`) et `test/split-rules.test.js` (8 tests) ; décisions du propriétaire appliquées (reste d'arrondi à la plateforme, montant brut, remboursement au prorata, rien d'actif par défaut) ; `npm test` 739/739 en local (PostgreSQL 16). Rien n'est branché : aucun comportement existant ne change. Étape 2 (migration 107) : en attente d'autorisation |
| 5 lot 3 — Moteur de répartition, étape 2 : migration 107 (TASK-011, 30/11) | RÉALISÉ, VÉRIFIÉ EN LOCAL | Tables `ika_split_rules` et `ika_split_allocations`, retour arrière `scripts/rollback/107_repartition_revenus_down.sql`, test `test/split-rules-pg.test.js` ; PR n°62 fusionnée (commit `e4fba2d`) ; vérification après fusion (Claude Code, 2026-11-30) : `npm test` 743/743 sur PostgreSQL 16 local au commit de fusion `e4fba2d`, `stamp-sw:check` à jour ; 2 contrôles `test` réussis sur la PR n°62. Migration 107 en production : non déployée (Auto-Deploy de Render désactivé, déclaré le 2026-11-30) |
| 5 lot 3 — Moteur de répartition, étape 3 : service et parts au journal (TASK-011, 30/11) | RÉALISÉ, VÉRIFIÉ EN LOCAL | PR n°64 fusionnée le 30/11 à 11h27 UTC. `server/services/revenue-split.js` branché sur les commandes (confirmation, remboursement) ; parts au journal (origine « SPLIT ») hors des totaux ; une seule répartition par paiement ; reprise au prorata du cumul ; versions sans chevauchement ; interrupteur `revenue_split` coupé par défaut ; `npm test` 745/745 sur PostgreSQL 16 local, `stamp-sw:check` à jour. Limites : toutes les parts des bénéficiaires sont écrites en `PARTNER_COMMISSION` (la règle n'a pas de type de bénéficiaire ; distinguer agence ou tiers demanderait une migration 108) ; seuls les paiements de commandes sont répartis (pas les anciens paiements Premium) ; règles gérées par le service seulement, sans route ni écran (étape 4) |
| 5 lot 3 — Moteur de répartition, étape 4 : routes et écran (TASK-011, 30/11) | RÉALISÉ, VÉRIFIÉ EN LOCAL | PR n°65 fusionnée le 30/11 à 11h38 UTC (commit `9bd5c0f`). Routes `/api/staff/economy/split`, écran Owner Center « Règles de répartition », ventilation dans l'écran du journal ; `npm test` 750/750 sur PostgreSQL 16 local, `stamp-sw:check` à jour ; recette navigateur (base jetable) : création, simulation 10 000 → 4 000 / 6 000, activation, interrupteur ; débordement 0 en clair, sombre, ordinateur et mobile ; 0 erreur console. Production non vérifiée |
| 5 lot 4 — Portefeuilles, étape 1 : lecture des soldes (TASK-012, 30/11) | RÉALISÉ, VÉRIFIÉ EN BAC À SABLE | PR n°68 fusionnée le 30/11 à 13h20 UTC. `server/services/wallets.js`, `server/routes/economy-wallets.js` (`GET /api/me/wallet`, `GET /api/staff/economy/wallets` et `/:partnerId`, permission `economie.commissions`), `test/wallet-lecture-pg.test.js`, `docs/PORTEFEUILLES.md` ; sans migration. 2 contrôles `test` réussis sur la PR (détail non lu) ; `npm test` 751/751 sur PostgreSQL 16.15 dans le bac à sable de l'agent, sur `main` au commit `7bebd12`, 0 échec, 0 ignoré ; `stamp-sw:check` à jour. Production non vérifiée |
| 5 lot 4 — Portefeuilles, étape 2 : commissions d'apporteurs au journal (TASK-012, 30/11) | RÉALISÉ, VÉRIFIÉ EN BAC À SABLE | PR n°71 (niveau C) fusionnée le 30/11 à 19h18 UTC. Migration 108 (colonnes `referral_commission_id`, `referral_seq` sur `ika_financial_entries`, rang unique, contraintes de signe), retour arrière `scripts/rollback/108_*_down.sql` ; `server/services/referral-journal.js` branché sur `decideCommission` et `onOrderRefunded` ; interrupteur `referral_journal` coupé par défaut (`/api/staff/economy/referral/journal`) ; origine `REFERRAL` hors des totaux du journal ; `test/referral-journal-pg.test.js`. `npm test` 752/752 sur PostgreSQL 16 (bac à sable de l'agent), `stamp-sw:check` à jour ; 108 appliquée → retour arrière (écriture conservée, colonnes retirées) → réappliquée → relancée sans effet. Non vérifiés : navigateur (aucun écran nouveau hors une ligne des totaux du journal), production. Voir `docs/COMMISSIONS_APPORTEURS_JOURNAL.md` |
| 5 lot 4 — Portefeuilles, étape 3 : écrans (TASK-012, 30/11) | RÉALISÉ, RECETTE DÉCLARÉE CONFORME | PR n°72 fusionnée le 30/11 à 20h33 UTC (commit `1d75119`) ; niveau A, aucune migration. `public/js/owner/v-wallets.js`, `wallet-format.js`, entrée de menu Superadmin, bloc portefeuille de l'apporteur dans `public/js/pages/apporteur.js`, `test/portefeuilles-ecran.test.js`. 2 contrôles `test` réussis (détail non lu). Recette navigateur (clair, sombre, mobile, état vide) : « tout est conforme », déclaré par le propriétaire, sans résultat chiffré, non vue par l'agent. Production non vérifiée |
| 5 lot 4 — Portefeuilles, étape 4 : script de reprise des commissions (TASK-012, 30/11) | RÉALISÉ, FUSIONNÉ, CONTRÔLE `test` RÉUSSI (détail non lu) | PR n°74 fusionnée le 30/11 à 22h09 UTC (commit `d79d121`) ; niveau C pour l'opération de données, le code ne touche aucune base. `server/lib/referral-backfill.js`, `scripts/reprise-commissions-journal.mjs` (simulation par défaut ; refuse d'écrire si `referral_journal` est coupé), `test/referral-backfill-pg.test.js`, `docs/REPRISE_COMMISSIONS_JOURNAL.md`. 2 contrôles `test` réussis sur la PR (relus via l'API ; nombre de tests non consigné) ; aucun `npm test` local. Le script n'a jamais été lancé à la connaissance de l'agent, ni en simulation ni en écriture. Production non vérifiée |
| 5 lot 5 — Retraits (§20.1) | RÉALISÉ, FUSIONNÉ, CI RÉUSSIE | Étapes 1 à 4 fusionnées (PR #79, #83, #85, #90, #92 ; migrations 109 à 111). PR #92 : PayDunya PUSH pour Orange Money Mali uniquement, Wave/Moov manuels. CI finale workflow #1191 : 813/813, 0 échec, 0 ignoré. Recette navigateur et essais PayDunya réels non effectués ; aucun déploiement. Interrupteurs toujours coupés ; conditions réglementaires et reprise des commissions avant ouverture réelle. |
| 5 lot 5 — Retraits, étape 1 : demandes et contrôle du solde (TASK-014, 01/12) | RÉALISÉ, FUSIONNÉ, CI RÉUSSIE | PR n°79 fusionnée par le propriétaire le 01/12 à 00h57 UTC ; migration 109 additive et retour arrière, tables des moyens de paiement/demandes/événements, service et routes, interrupteur `payouts` coupé par défaut, permission `economie.retraits`. Contrôles CI réussis sur la PR ; `npm test` 771/771 et migration appliquée/retirée/réappliquée sont des résultats consignés par l'agent précédent, non réexécutés dans cette session. Production non vérifiée.
| 5 lot 5 — Retraits, étape 2 : validation et exécution manuelle (TASK-014, 01/12) | RÉALISÉ, FUSIONNÉ, CI RÉUSSIE | Migration additive 110 et retour arrière `scripts/rollback/110_retraits_validation_execution_down.sql` ; `server/lib/payout-rules.js`, `server/services/payouts.js`, `server/routes/economy-payouts.js` ; vérification du moyen de paiement, validation, seconde validation Superadmin au seuil, rejet, exécution manuelle avec référence obligatoire, échec et régularisation ; écritures `PAYOUT` et `PROVIDER_FEE` liées, unicité par demande ; interrupteur `payout_manual` coupé par défaut et subordonné à `payouts`. Tests `test/payout-rules-etape2.test.js` et extension de `test/payouts-pg.test.js`. PR n°83 et n°85 fusionnées ; contrôles CI des deux PR réussis ; CI de `main` réussie au commit `169530ab` (03:48 UTC). Aucun `npm test` local exécuté dans cette session ; aucun paiement réel ni déploiement production vérifié. Voir `docs/RETRAITS.md`. |
| 5 lot 6 — Transactions immobilières (modules 4 et 5, §7 et §8) | EN COURS | TASK-015 : étapes 1 (PR n°95) et 2 (PR n°96, migration 112 non déployée) fusionnées ; CI `main` réussie (run 46693810043) ; `npm test` 819/819 en bac à sable le 01/12 après correctif du test transactions (échec intermittent). Interfaces et recette à faire ; commission bloquée (verrou juridique) |
| 6 — Services complémentaires (contacts qualifiés, vérifications, visites, publicités, services professionnels, gestion immobilière) | À FAIRE | Proposition TASK-017 ; aucune migration correspondante (consentement et accès aux contacts, services professionnels, gestion immobilière). Les anciennes tables de bannières et de campagnes (041, 046) ne sont pas intégrées au moteur économique |
| 7 — Recette finale (sécurité, non-régression, mobile, documentation, préparation au lancement) | À FAIRE | Documents du §32 manquants (TASK-018) ; fournisseurs réels non testés |
## 9. Feuille de route post-lancement

| Fonctionnalité | Statut | Décision validée / périmètre |
|---|---|---|
| Gestion centralisée des contacts et du routage des messages | À FAIRE — POST-LANCEMENT | Dans le Owner Center, le Superadmin dispose d’abord d’un interrupteur général pour activer/désactiver la fonctionnalité. Lorsque la fonctionnalité est activée, une liste affiche une ligne par catégorie — **Compte standard, Compte annonceur, Compte agence, Compte premium** — avec un interrupteur indépendant sur chaque ligne pour inclure ou exclure cette catégorie. À la première configuration, l’interrupteur général et les quatre interrupteurs de catégories sont désactivés par défaut. Seules les catégories dont l’interrupteur est activé sont couvertes ; les catégories désactivées conservent le fonctionnement normal. Pour chaque catégorie activée, les modes de contact sont : coordonnées du propriétaire, coordonnées centralisées IKA SÔ ou contact personnalisé par annonce. Les boutons « Appeler » et « WhatsApp » utilisent le contact du mode actif. La messagerie interne liée aux demandes de contact des annonces de ces catégories est dirigée vers les comptes Superadmin et Admin désignés, et non directement vers le propriétaire. Les catégories non couvertes gardent le routage normal vers le propriétaire. Les droits d'accès, destinataires, règles de réponse et traces des échanges seront précisés dans le cahier des charges détaillé. |

**Règle de planification :** cette fonctionnalité est réservée à une phase post-lancement. Depuis le Owner Center, le Superadmin active d’abord la fonctionnalité avec un interrupteur général. La liste des quatre catégories (Compte standard, Compte annonceur, Compte agence, Compte premium) apparaît avec un interrupteur indépendant sur chaque ligne pour choisir précisément les comptes couverts. L’interrupteur général et tous les interrupteurs de catégories sont désactivés par défaut ; aucune catégorie n’est couverte avant activation explicite du Superadmin. Le routage centralisé des appels, WhatsApp et messages internes ne s'applique qu'aux catégories activées ; les autres conservent le contact et le routage normaux vers le propriétaire. Aucun développement, changement de code, migration, modification de base de données ou déploiement n'est autorisé par son inscription dans cette feuille de route. Un cahier des charges détaillé et un audit ciblé de l'existant devront précéder toute demande de développement.
- 28 novembre 2026 : **RÉALISÉ, VÉRIFIÉ EN LOCAL** — réunion des PR #19, #20 et #21 (`integration/pr-19-20-21`) : restes de conflit retirés, migration des expirations renumérotée 099, confidentialité des conversations centralisées corrigée, interrupteur Messagerie appliqué à la boîte commune, garde-fou du dépôt ajouté. Parcours navigateur local (écrans publics, vendeur, Owner ; bureau et mobile) et PostgreSQL local. Non vérifié sur le serveur en ligne.


- 1er décembre 2026 : **TASK-014 étape 4 — intégration PayDunya PUSH fusionnée**. PR n°92 fusionnée par le propriétaire à 05:43 UTC (commit `496fa62a5bbc87afcc34cba0605f3f83a59833ee`). Orange Money Mali uniquement en XOF ; Wave/Moov restent manuels. Migration additive 111, client, routes, callback SHA-512, statut durable et UI. CI finale workflow n°1191 sur le HEAD `bfb20c38062e58f244fcde0acce1e9cadaac7556` : `npm ci`, `stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré. Aucun secret dans Git, appel réel, paiement, activation, test navigateur, déploiement ou changement Neon/Render/production. La documentation publique ne confirme pas de sandbox v2 PUSH ; fournisseur non déclaré opérationnel.


- 1er décembre 2026 : **TASK-016 — DÉVELOPPEMENT EN COURS, BRANCHE NON FUSIONNÉE**. Accord niveau C reçu pour créer migration 113 et rollback dans `feature/task-016-abonnements-sponsoring` uniquement. Socle SQL, service des abonnements agences, prix mensuel × durée 1/3/6/12, périodes et avantages figés, historique append-only, alertes J-7/grâce/suspension, configuration Superadmin des plans, page client « Mes formules et promotions », création et suivi de campagnes sponsorisées, validation avant diffusion et rotation équitable par impressions. Produits initiaux tous inactifs. CI complète workflow 1494 réussie sur `6afee81` ; workflow 1511 sur HEAD `74d7e1d` : `stamp-sw:check` réussi, tests npm en cours lors de la mise à jour. Aucun accès/changement Neon ou Render, aucune migration exécutée sur base réelle, aucune activation commerciale réelle, aucune fusion ni aucun déploiement. Restent affichage des emplacements contextuels dans les pages concernées, tests finaux, recette navigateur et validation du propriétaire.


## Livraison intermédiaire — 1er décembre 2026 — TASK-016 (branche uniquement)

### RÉALISÉ — éléments effectivement développés
- Abonnements agences indépendants du Premium : Standard, Professionnelle, Entreprise ; durées 1, 3, 6, 12 mois ; prix mensuel × mois sans remise automatique ; calcul et validation côté serveur.
- Périodes d'achat historisées avec prix, durée et photographie des avantages ; les avantages d'une période future ne prennent effet qu'à leur date de début ; les modifications du catalogue ne réécrivent pas les achats antérieurs.
- Cycle d'échéance : alerte J-7, grâce de 3 jours, suspension des avantages ; profil et annonces conservés. Renouvellement en mois calendaires et correction des fins de mois.
- Quota `listingCap` raccordé au contrôle de publication. La progression Standard ≤ Professionnelle ≤ Entreprise est imposée côté serveur et dans l'écran Superadmin.
- Sponsoring : campagne en brouillon, commande dédiée, paiement confirmé, validation Superadmin avant diffusion ; la durée commence à la validation. Une campagne possède un emplacement principal. Rotation par impressions croissantes, dernière diffusion la plus ancienne puis identifiant stable ; compteur incrémenté uniquement pour les campagnes renvoyées (maximum trois). Une commande en attente maximum par campagne est garantie par index unique partiel.
- Emplacements raccordés à l'accueil et à la recherche : HOMEPAGE, CITY, NEIGHBORHOOD, CATEGORY et RECOMMENDATIONS ; une campagne CITY peut être proposée sur les pages de quartiers de sa ville.
- Notifications internes, email et SMS selon préférences ; WhatsApp agence exige le modèle Meta approuvé `WHATSAPP_TEMPLATE_AGENCY_SUBSCRIPTION` et le consentement.
- Écrans : « Mes formules et promotions », création/suivi de campagnes liées à une annonce publiée, configuration Superadmin des prix et quotas d'annonces.
- Produits commerciaux initiaux : Standard 5 000, Professionnelle 15 000, Entreprise 30 000 FCFA/mois ; sponsoring 3/7/15/30 jours à 1 000/2 000/3 500/5 000 FCFA. Ils restent inactifs par défaut.

### Fichiers créés
- `migrations/113_agency_subscriptions_sponsoring.sql`
- `scripts/rollback/113_agency_subscriptions_sponsoring_down.sql`
- `server/lib/agency-subscriptions.js`
- `server/services/agency-subscriptions.js`
- `test/agency-subscriptions.test.js`
- `test/agency-subscriptions-pg.test.js`
- `test/agency-subscriptions-service-pg.test.js`

### Fichiers modifiés
- Backend : `server/services/orders.js`, `server/services/economy-activators.js`, `server/services/index.js`, `server/services/stats.js`, `server/routes/index.js`, `server/index.js`, `server/config.js`, `server/lib/notifier.js`, `.env.example`.
- Interface client : `public/js/pages/formules.js`, `public/js/pages/home.js`.
- Interface Superadmin : `public/js/owner/v-economy.js`, `public/js/owner/main.js`.
- Cache applicatif : `public/sw.js`.
- Documentation : `AI_CONTROL/03_TASKS/TASK-016_ABONNEMENTS_SPONSORING.md`, `AI_CONTROL/03_TASKS/TASK_BACKLOG.md`, `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, `AI_CONTROL/04_HANDOVER/LIVE.md`, `ARCHITECTURE_MONETISATION.md`, `SUIVI_EXECUTION.md`.

### Tests et preuves
- Workflow GitHub Actions 1494 : succès complet sur commit `6afee81`.
- Workflow 1511 : succès complet sur commit `74d7e1d`, y compris `npm run stamp-sw:check` et `npm test`.
- Workflow 1518 : succès complet sur le HEAD `8569f86`, y compris `npm run stamp-sw:check` et `npm test`. Workflow 1520 sur la mise à jour documentaire : en cours.
- Les tests PostgreSQL dédiés couvrent migration/idempotence/rollback, achat agence, montant et durée, photographie des avantages, échéance/grâce/suspension, commande campagne, validation Superadmin et rotation d'impressions.
- Les workflows précédents ont révélé puis permis de corriger : apostrophe SQL, déclencheur d'audit trop strict lors des suppressions, dates incohérentes dans le test de grâce, nom de marque codé en dur, empreinte service worker.

### EN COURS
- Attendre et lire la CI du HEAD `8569f86`.
- Vérifier la vue réelle sur Android et navigateur desktop : page formules, écran Superadmin, campagnes accueil et résultats.
- Préparer les essais de remboursement et de renouvellement sur scénarios supplémentaires.

### RESTANT
- Ajouter l'interface de création de campagne avec téléversement d'un visuel et lien externe ; le flux client actuel permet de promouvoir une annonce déjà publiée.
- Compléter les tests de concurrence, remboursement d'une période antérieure, renouvellement avec changement de catalogue et permissions multi-rôles.
- Recette responsive réelle, rapport de validation et mise à jour du manuel utilisateur.
- Demander séparément l'autorisation de fusion dans `main`, puis celle de déployer ; aucune de ces actions n'est couverte par l'autorisation actuelle.

### Risques et limites
- Aucun quota chiffré n'est imposé par défaut : le Superadmin les configure dans l'écran Formules agences ; seul `listingCap` est actuellement raccordé à un contrôle métier.
- Le lancement commercial exige l'activation explicite des interrupteurs global, module, catégorie, pays et produit.
- Le modèle WhatsApp agence doit être créé/approuvé dans Meta puis configuré dans Render ; sans cela, WhatsApp agence reste indisponible.
- La migration 113 n'a pas été exécutée sur une base réelle ; aucune base Neon ni environnement Render n'a été modifié.
- Aucun produit n'a été activé commercialement sur la base réelle ; aucune fusion, aucun déploiement, aucun rollback de production.

### Prochaine étape
Lire la CI du HEAD `8569f86`, corriger les derniers écarts, puis effectuer une recette navigateur/Android avant toute demande d'autorisation de fusion.

### Décision métier confirmée après la livraison intermédiaire
- Le propriétaire confirme l'interdiction de changer de formule avant l'échéance contractuelle exacte. Dès l'échéance atteinte, une autre formule devient commandable, y compris pendant la période de grâce qui commence après expiration. Le renouvellement de la même formule reste possible avant l'échéance et prend effet à la suite de la période déjà payée. Le service contrôle la règle à la création, validation et activation ; tests unitaire et PostgreSQL couvrent le refus avant échéance et l'autorisation dès expiration.


## 10. Mise à jour du 2 décembre 2026 — audit sponsoring TASK-016

- Audit statique en lecture seule du sponsoring de campagnes : rapport `AI_CONTROL/03_TASKS/TASK-016_AUDIT_TECHNIQUE_SPONSORING.md`.
- Points à traiter avant activation : interface visuel+lien non proposée ; annonce liée expirée non rejetée au moment de créer la campagne/commande ; temps payé qui continue si l'annonce devient invisible ; endpoint public qui compte chaque réponse sans limitation/déduplication visible ; dates d'une campagne payée modifiables par l'administration ; pause/reprise à décider ; statut ACTIVE potentiellement conservé après échéance ; tests webhook signé, placements, remboursement, expiration et concurrence à compléter.
- Le code comporte déjà les contrôles serveur de catalogue, propriétaire, commande, paiement, approbation Superadmin, rotation transactionnelle et désactivation lors du remboursement. Aucun contournement direct démontré par la lecture statique.
- Aucun test exécuté pendant cet audit ; aucune migration réelle, activation commerciale, modification Neon/Render ou déploiement. Corrections métier non réalisées et fusion non autorisée.


## 11. Mise à jour du 2 décembre 2026 — intégration de la correction pause sponsoring

- PR n°113 fusionnée dans `main` ; commit de fusion `22247ae2a438989dc93d66c4ae1d2386c26f370d`.
- Règle métier appliquée : option B, gel du temps contractuel pendant PAUSED et ajout de la durée exacte à `ends_at` lors de la reprise ; cumul des pauses successives ; dates payées protégées contre l'édition administrative générique.
- Migration additive 115 et rollback protégé ajoutés. La migration 115 n'a pas été exécutée sur une base réelle.
- CI du HEAD `fbcae40757b3d849ee80808813207236d205e3eb` : workflow 46800331181, job 143184812309, succès sur `npm ci`, `npm run stamp-sw:check` et `npm test`.
- Anciennes campagnes déjà PAUSED avant l'ajout du suivi et sans `pause_started_at` : reprise bloquée pour examen manuel ; aucune date historique n'est inventée.
- Restent ouverts dans l'audit sponsoring : S-01 interface visuel+lien ; S-02 annonce expirée acceptée avant paiement ; S-03 annonce liée devenue invisible pendant la campagne ; S-04 déduplication/protection des impressions ; S-07 expiration administrative ; S-08 tests HTTP/webhook signé, placements, remboursement et concurrence ; S-09 décision de stratégie de paiement à formaliser.
- Aucun réglage commercial activé, aucune migration réelle exécutée, aucun changement Neon/Render et aucun déploiement vérifié.


## 12. Mise à jour du 2 décembre 2026 — pause automatique des campagnes liées

- Décision propriétaire : option A pour l'indisponibilité d'une annonce liée. Si elle expire, la campagne payée est automatiquement mise en pause ; son temps est gelé et elle reprend après renouvellement uniquement si elle redevient publiée, visible et non expirée. Si elle est masquée ou suspendue par modération, la campagne reste en pause jusqu'à validation Superadmin. L'option B reste la règle distincte des pauses manuelles.
- Correction préparée dans `AI_CONTROL/03_TASKS/TASK-016_PAUSE_AUTO_ANNONCE_LIEE.md` sur `fix/task-016-pause-campaign-on-listing-expiry-v2`.
- Migration additive 116 et rollback protégé ; scheduler d'expiration réconcilie les campagnes payées ; journal des transitions automatiques ; tests PostgreSQL ajoutés pour expiration, renouvellement, masquage, refus ADMIN et validation SUPERADMIN.
- CI non encore vérifiée ; migration 116 non exécutée en production. Aucun réglage commercial, Neon/Render, donnée réelle ou déploiement modifié.


## Mise à jour du 2 décembre 2026 — P0-05, comptes Agence (Option C)

- Décision du propriétaire : le candidat peut déclarer une Agence, mais reste « En attente de vérification » jusqu'à l'acceptation des justificatifs.
- L'accès à la catégorie commerciale AGENCY exige le cumul d'une demande Agence approuvée et d'un justificatif d'agence accepté/enregistré côté serveur.
- État technique observé sur la branche P0 : `server/lib/account-category.js` applique déjà ce cumul ; `server/services/monetization.js` fournit les deux états depuis la base ; `server/services/agency-subscriptions.js` exige la catégorie AGENCY avant les formules et abonnements.
- Limite repérée : le test `test/monetisation-policy.test.js` contenait encore l'ancien attendu qui accordait AGENCY au seul rôle affiché. Il est corrigé pour couvrir les quatre combinaisons approbation/document.
- La règle est inscrite dans `CAHIER_DES_CHARGES.md` (version 1.1) et dans le cahier d'ordonnance via un addendum.
- L'écran `advertiser-apply.js` présente le statut RCCM et indique le blocage des fonctions professionnelles ; le service `listMine` renvoie le statut du dernier justificatif sans exposer le fichier. Tests de contrat ajoutés.
- À vérifier encore : recette navigateur et refus HTTP par rôle sur les routes professionnelles. Aucun contrôle de production, SMS réel ni validation juridique n'est revendiqué.


## Complément du 2 décembre 2026 — affichage du statut Agence P0-05

- Correction de l'état visible du dossier : une demande Agence approuvée sans RCCM accepté reste affichée « Agence — En attente de vérification » ; un RCCM accepté sans approbation de la demande ne débloque pas l'agence ; le message « Agence vérifiée » n'apparaît qu'après les deux validations.
- Logique d'affichage isolée dans public/js/agency-application-state.js et couverte par test/agency-application-state.test.js (4 scénarios : attente de RCCM, validation complète, justificatif seul, priorité à une demande en cours).
- La protection serveur reste la source de vérité : account-category.js exige approbation + justificatif accepté ; les API professionnelles restent refusées avant ces deux validations.
- Contrôles : CI #2471 réussie (861/861) sur le commit antérieur bee4940f. Le commit actuel inclut de nouveaux changements d'interface/tests ; sa CI doit être vérifiée séparément. Aucun test navigateur/Android exécuté dans cette étape.
- Aucun merge, déploiement, migration réelle, accès Neon/Render ou production.


## Complément P0-05 — cohérence des statuts Agence dérivés (2 décembre 2026)

- Correction d'un défaut du centre Premium : les variables de certification Agence n'étaient pas définies dans le service d'accès ; elles sont désormais calculées à partir du justificatif accepté ET de la dernière demande Agence approuvée. Le critère RCCM transmis au moteur de certification est neutralisé tant que les deux conditions ne sont pas réunies.
- Profil public : le badge « Agence vérifiée », le nom commercial et le critère de confiance ne sont plus dérivés de la seule présence de agency_verified_at ; l'approbation de la demande Agence la plus récente est également exigée.
- Statistiques annonceur : les indicateurs agencyVerified et le nom public suivent désormais la même double validation.
- Règle pure centralisée dans server/lib/account-category.js (isAgencyVerified) ; tests ajoutés dans test/account-category.test.js et test/advertiser-center.test.js.
- Service worker : le contrôle de cohérence du cache est de nouveau valide sur le head 21b846528441c9f052630617edb43556e952b703 (version ika-so-4f09138bea). Les exécutions CI #2641 (push) et #2642 (pull_request) ont franchi npm ci et stamp-sw:check ; npm test était encore en cours au dernier contrôle. Les anciens échecs de stamp sur des heads précédents ne constituent pas le résultat du head courant.
- Non exécuté : recette navigateur/Android, matrice complète des 215 routes staff, restauration réelle sur instance jetable, contrôle de MFA_ENCRYPTION_KEY en environnement, validation APDP.
- Garde-fous maintenus : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès ou changement Neon/Render/production.


## Complément — accès aux avantages d'abonnement et tests Premium (2 décembre 2026)
- Défaut de révocation corrigé : benefitsFor() vérifie maintenant la catégorie AGENCY avant de renvoyer les avantages d'un abonnement ; une demande Agence plus récente en attente retire donc immédiatement l'accès aux avantages, même si un ancien abonnement existe encore.
- Tests d'intégration PostgreSQL : le scénario TASK-016 vérifie désormais le refus de availablePlans() et benefitsFor() après passage de la dernière demande AGENCE à PENDING.
- Tests Premium actualisés : le profil certifié est simulé selon la requête de double validation actuelle ; l'assertion du numéro confirmé vérifie la règle conditionnelle phoneConfirmedForPremium et l'exception configurée, au lieu d'une position fixe dans le code.
- CI #2642 (PR, head antérieur 21b846) avait signalé cinq tests en échec ; les causes identifiées ont été corrigées ou les fixtures statiques alignées sur les règles actuelles. Les exécutions #2657/#2658 concernent le head 2ab52 et restaient en cours ; le nouveau head 548906927f22d27b00a8201ce77481bd51d9816a doit encore recevoir une CI complète.
- Aucun merge, déploiement, migration réelle, ni accès à la production.


## Complément — alignement des routes de modération des comptes (2 décembre 2026)
- Écart de la cartographie fermé : GET /staff/accounts et POST /staff/accounts/:id/status utilisent maintenant requireOwnerGate(moderation), au lieu du module users qui rejetait MODERATOR avant l'appel métier.
- Les services conservent les gardes fines : moderation.review pour la consultation, moderation.restrict pour la sanction, avec assertCanSanction qui encadre les actions selon le rang de l'acteur et de la cible.
- Tests HTTP ajoutés : USER refusé ; MODERATOR autorisé pour les actions de modération ; ADMIN sans délégation moderation refusé ; ADMIN délégué et SUPERADMIN autorisés.
- Les matrices explicite et cartographie des routes staff sont mises à jour. Le nombre total de routes reste 215 ; ces deux routes restent dans la catégorie des gardes explicites, seule la nature du module change.
- CI #2683 (push) déclenchée sur le head documentaire 141c27bae0f2419c5a70f7de95c15bf9738fc35c ; état initial : en attente. Les exécutions précédentes ont montré les tests à corriger ; ne pas considérer ce head validé avant le résultat complet.
- Aucun merge, déploiement, migration réelle ni accès production.


## Complément — affichage du statut Agence dans Mon profil (2 décembre 2026)
- L'écran Mon profil ne présente plus tous les comptes déclarés comme « Agence vérifiée ». Il affiche le statut réel issu du serveur : DECLARED, PENDING_DOCUMENTS, PENDING_APPROVAL, REJECTED ou VERIFIED.
- Le texte explique que les fonctions professionnelles restent bloquées jusqu'à la double validation. L'envoi du RCCM n'est proposé que lorsqu'aucun justificatif accepté n'est enregistré.
- Fichier modifié : public/js/pages/account.js. Recette navigateur/Android à faire ; la CI de cette dernière modification doit encore être confirmée, notamment le contrôle de version du service worker car account.js appartient au shell mis en cache.


## Vérification du cache après l'écran Mon profil (2 décembre 2026)
- Le contrôle CI a détecté le cache service worker périmé après la modification de public/js/pages/account.js : version attendue ika-so-46503ffc6d.
- public/sw.js a été restampé avec cette version. Le nouveau head doit encore confirmer npm run stamp-sw:check et l'ensemble des tests ; aucun résultat de CI n'est présumé.


## Précision de la correction benefitsFor (2 décembre 2026)
- benefitsFor est un helper interne également consulté par les parcours de publication standard : il ne doit pas lever 403 pour un compte non AGENCY. Il retourne désormais un objet vide lorsque la catégorie AGENCY n'est plus accordée.
- Pour une agence dont la dernière demande est en attente/refusée, les avantages de l'ancien abonnement ne sont plus appliqués ; pour un annonceur standard, le parcours publication continue normalement.
- Le test PostgreSQL agence vérifie le retour vide après révocation ; les tests publication génériques vérifient la non-régression.

## 08/12/2026 — PWA : retour de la connexion Google
- **RÉALISÉ, NON VÉRIFIÉ SUR TÉLÉPHONE** : session revérifiée au retour au premier plan. `npm test` 975 réussis / 0 échec / 61 ignorés ; contrôle Chromium avec API simulée.


## 10/12/2026 — TASK-042 / Lot 7 : recette responsive, accessibilité et non-régression

- PR #226 ouverte en brouillon ; aucune fusion ni aucun déploiement.
- Owner Control Center : lien d'évitement du contenu principal ; menu mobile avec aria-controls/aria-expanded, inert/aria-hidden à la fermeture, dialogue modal, arrière-plan inert, fermeture Échap, boucle Tab/Shift+Tab et restitution du focus.
- Tests ajoutés : test/task-042-responsive-accessibility.test.js.
- CI #48511279388 sur le HEAD applicatif/test 6bdd1521bc753cdde650a8e98b72eeb64fb19949 : npm ci et stamp-sw:check réussis ; npm test = 1 087 réussis, 0 échec, 0 ignoré.
- Le HEAD documentaire final 9efd2b3919187c8561e7b9aa2aed76b77d1666d7 ne diffère du HEAD testé que sur quatre fichiers de suivi ; CI #48511665462 encore en cours au dernier contrôle.
- Recette publique en lecture seule : accueil desktop par défaut (~1280–1440 px). Largeurs 360/390/768 px, clavier réel, lecteur d'écran et espaces authentifiés non testés.
- Anomalie de données : trois annonces classées Terrain ont des titres maison/villa ; filtres Maison/Appartement vides sur l'échantillon public. Le filtre serveur applique la catégorie enregistrée ; aucune donnée modifiée.
- Aucune migration, donnée, secret, dépendance, workflow, permission métier, endpoint, Render, Neon ou production modifiés.


## 10/12/2026 — Fusion TASK-042 / Lot 7 et poursuite TASK-043

- PR #226 confirmée fusionnée par le propriétaire à 10:32:21 UTC dans main ; commit de fusion 3d52acc29b7cec0019aadfc87f4b5242a6697f68.
- CI post-fusion #48526048539 : 1 087 tests réussis, 0 échec, 0 ignoré ; npm ci et stamp-sw:check réussis.
- Recette publique post-fusion sur viewport desktop estimé à 1366 px : navigation, hero, filtres, catégories, annonces, quartiers, annonceurs, confiance, contact et footer observés ; aucun débordement horizontal détecté.
- Le navigateur automatisé ne permet pas de régler le viewport : 360/390/768 px non testés réellement. Aucune conclusion de conformité mobile ne peut être tirée.
- Contrôle API précédent : trois annonces category=Terrain avec titres maison/villa ; Maison/Appartement vides sur l'échantillon ; aucune donnée modifiée. Extraction desktop signale une carte répétée ; identifiant à confirmer.
- TASK-043 : branche feat/task-043-lot7-postmerge-responsive-tests-2026-12-10 ; ajout de test/task-043-public-responsive-regression.test.js (3 tests statiques) ; CI #48526822081 en cours au dernier contrôle.
- Aucun changement Render, Neon, production, SQL, migration, données, secrets, dépendances, workflows ou permissions.

- TASK-043 : première CI du test statique responsive a échoué sur une assertion regex qui n'acceptait pas le point-virgule final de la déclaration CSS ; le test a été corrigé (point-virgule facultatif), sans modification du CSS applicatif. Run du HEAD corrigé #48527421077 en cours.


## 10/12/2026 — TASK-044 : corrections responsive et accessibilité
- PR #228 ouverte en brouillon sur `feat/task-044-responsive-accessibility-real-tests-2026-12-10`, HEAD `f670a24fa591d50dedba27c1d97f58897688e6b4` ; aucune fusion ni mise en production.
- Menu mobile public rendu modal accessible : ARIA, focus initial, confinement Tab/Shift+Tab, Échap, restitution du focus, arrière-plan inert/aria-hidden restauré et scroll body verrouillé/restauré.
- CSS : safe-area du tiroir et de la barre basse, cible menu 44 px, ajustement de l'en-tête entre 360 et 380 px. Service Worker : seule l'empreinte VERSION régénérée.
- Cinq tests TASK-044 ajoutés. CI push #48534051734 et PR #48534035536 réussies sur le HEAD final : npm ci, stamp-sw:check, npm test ; 1 095/1 095, 0 échec, 0 ignoré.
- Recette navigateur publique : accueil chargé ; impossible d'ouvrir DevTools ou de régler le viewport. 360/390/768 px non testés réellement ; aucun audit axe/Lighthouse ou lecteur d'écran réel.
- Aucun SQL, migration, donnée, secret, dépendance, workflow, permission métier, endpoint, Render, Neon, production, déploiement ou rollback.
- Statut : PARTIELLEMENT TERMINÉE ; recette réelle multi-viewport et validation propriétaire encore ouvertes.


## Addendum du 10/12/2026 — état après fusion et recette publique post-fusion

- Correction de l'état documentaire antérieur : la PR #228 n'est plus en brouillon. Elle a été fusionnée dans `main` le 10/12/2026 à 15:13:21 UTC ; commit de fusion `b6282301107b4c21e94d330ee6dc944ff4465aa6`.
- CI post-fusion push #48577540174 : succès sur les étapes `npm ci`, `npm run stamp-sw:check` et `npm test`. Résultat : 1 095 tests réussis, 0 échec, 0 ignoré.
- Recette navigateur post-fusion : run `5dde787a-5b03-4d7b-8e94-7ec7f7456eef`. Page publique chargée ; largeurs observées environ 982 px et 1280 px, sans débordement horizontal ni chevauchement détecté à ces largeurs.
- L'outil ne permet pas de régler le viewport : 360×800, 390×844 et 768×1024 ne sont pas testés. Sur la vue desktop, la navigation horizontale est affichée et aucun hamburger ni navigation basse n'est visible ; ce constat desktop ne certifie pas le comportement mobile.
- Tab a permis de parcourir les contrôles et un focus visible a été observé sur « Acheter ». Shift+Tab et restitution du focus non testés. Échap n'a produit aucun effet visible, aucun dialogue mobile n'étant ouvert dans cette vue.
- Pas de connexion, formulaire soumis, message envoyé ou donnée modifiée. Aucun changement de configuration Render/Neon, aucune migration ni aucun déploiement vérifié/revendiqué.
- Statut ajusté : code fusionné et CI post-fusion réussie ; validation responsive/accessibilité réelle reste partielle jusqu'à recette manuelle sur appareils/viewports appropriés.


## 12/12/2026 — TASK-049 : réconciliation documentaire du plan directeur
- Référence main : `8544db02feecdad188d2370f2195457c8c4f8fb9` ; PR #255/TASK-048 fusionnée ; CI #48924883192 réussie sur les jobs tests, Docker et Service Worker.
- Fiche et rapport TASK-049 créés sur la branche documentaire `docs/task-049-plan-directeur-reconciliation-2026-12-12` ; voir `AI_CONTROL/08_REPORTS/TASK-049_PLAN_DIRECTEUR_RECONCILIATION_2026-12-12.md`.
- Sources canoniques mises à jour sans créer de nouveau registre. Aucun changement applicatif, SQL, migration, données ou production.
- Tests locaux : non exécutés ; CI du HEAD de référence : réussie ; CI de la PR documentaire : à vérifier.


- TASK-049 / PR #256 : CI #48960846657 réussie sur `cad821cdc0b6c90817b6d5a046b22b26650bf639` (tests, Docker, Service Worker). Le commit de synchronisation suivant est documentaire ; son CI doit être vérifié avant fusion. Aucune fusion par l'agent.


## 12/12/2026 — reprise TASK-025 / recalage de la matrice staff

- Référence : main au commit 87b726fbfdbcd1329a42e9112a0e01fb71dd944f.
- TASK-049 / PR #256 fusionnée par le propriétaire ; CI post-fusion #48962221363 : tests PostgreSQL, Docker et Service Worker réussis.
- Nouvelle branche dédiée : audit/task-025-matrix-reconciliation-2026-12-12.
- Compteurs actuels attendus par test/staff-routes-guard.test.js : 226 routes runtime, 225 déclarations statiques, 123 gardes explicites et 102 protections au niveau service. Les anciens compteurs 216/215 et 119/96 sont périmés.
- Le test d'accès dynamique confirme 401 sans session ; le contrôle statique n'est pas une recette exhaustive des permissions par rôle. Les tests HTTP ciblés de test/p0-security-http.test.js doivent être réutilisés.
- Ancienne branche de reprise : 3 commits en avance, 903 en retard ; matrice identique à main, relais historique non repris.
- Aucun code, SQL, migration, donnée, secret, environnement Render/Neon/production ou déploiement modifié. Tests locaux non exécutés dans ce lot documentaire.


## 20/12/2026 — TASK-016 : reprise automatique après rétablissement d'une annonce modérée

- Décision du propriétaire : une campagne payée suspendue pour modération doit reprendre automatiquement dès que l'annonce est rétablie et validée comme publiable, sans intervention Superadmin.
- Branche de travail : `fix/task-016-auto-resume-moderation-2026-12-20`, issue de la branche d'intégration `Nouvelle/Conception_de_sponsoring`.
- Service : `server/services/listing-expiry.js` ; les causes `LISTING_EXPIRED` et `LISTING_REVIEW` sont désormais reprises automatiquement lorsque l'annonce est publiée, visible et non expirée.
- Audit : nouvel événement `RESUMED_LISTING_RESTORED`, autorisé par la migration additive 137 ; rollback conservateur préparé.
- Test PostgreSQL : `test/agency-subscriptions-service-pg.test.js` vérifie qu'une annonce encore masquée ne relance pas la campagne, puis que le rétablissement entraîne la reprise sans action Superadmin et prolonge la date de fin de la durée de pause.
- PR #342 ouverte vers `Nouvelle/Conception_de_sponsoring` ; HEAD final à contrôler. Aucune exécution de test local ou CI revendiquée à ce stade.
- Aucun changement sur `main`, aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration réelle, aucune donnée ni paiement réel.

## 14/12/2026 — Corrections de l'audit du 13/12

- Statut : TERMINÉ ET VÉRIFIÉ en local pour A-01 à A-11, A-14 à A-22, A-26 à A-34 ; `npm test` 1183/1183.
- Restent : A-12, A-13, A-23 (partiel), A-24, A-25 (voir `AI_CONTROL/03_TASKS/AUDIT_2026-12-13_CORRECTIONS.md`).
- Branche `Correction-audit-13-12-2026` ; aucune fusion, aucun déploiement, aucune migration.

## 14/12/2026 (soir) — Second lot de l'audit

- TERMINÉ ET VÉRIFIÉ : A-08, A-13 (connexion), A-14 (base), A-23, A-24 ; migration 136 et retour arrière testés ; `npm test` 1186/1186.
- Reste : A-12 (décision du propriétaire).

## 14/12/2026 (soir) — A-12 et demande de fusion

- TERMINÉ ET VÉRIFIÉ : purge automatique coupée par défaut, annonces exclues ; `npm test` 1187/1187 ; démarrage serveur vérifié avec et sans activation.
- PR de `Correction-audit-13-12-2026` vers `main` : fusion réservée au propriétaire.
