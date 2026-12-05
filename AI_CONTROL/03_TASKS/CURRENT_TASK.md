# Mise à jour du 04/12/2026 — TASK-025 / branches internes et journaux d'audit

- Revue statique effectuée sur `main` : branches de `moderation`, `reviews`, `trust`, `activations`, `monetization`, `agency-subscriptions`, services d'audit, routes et migrations 022/061.
- Points conformes : décisions annonces, sanctions comptes, changements de rôle staff, mise à la une et modération des avis utilisent des transactions incluant leur audit ; les tests avis couvrent le rollback.
- Écarts P1 consignés dans `AI_CONTROL/08_REPORTS/2026-12-04_AUDIT_BRANCHES_INTERNES_JOURNAUX.md` : migration 061 sans garde append-only SQL ; routes qui ignorent les erreurs `moderationAudit.log` ; flux Trust (décision justificatif, révocation badge, liste noire) non atomiques ; `dismissReport` accepte l'absence de ligne et n'est pas atomique ; masquage commentaire non atomique.
- Écart P2 : `moderationAudit.log` renvoie silencieusement null si champs manquants ; aucune écriture applicative `INSERT INTO ika_admin_audit` repérée (hors fonction de purge), alors que `accounts.audit` écrit dans `ika_audit`.
- Branche documentaire dédiée : `audit/task-025-internal-audit-logs-2026-12-04`. Aucun code applicatif ni migration modifiés dans ce lot ; aucune migration réelle, aucune base de production consultée.
- PR #151 CI confirmée verte sur le HEAD `2466c9b763829135393fd16eeb7220231df8d715` (runs #3323/#3324), PR toujours brouillon et non fusionnée.
- Prochaine étape proposée : lot correctif isolé, d'abord append-only E09 et transactions Trust/modération, avec tests PostgreSQL de rollback et tests HTTP par rôle. Aucun merge ou déploiement sans décision du propriétaire.

---


# Mise à jour de session — 04/12/2026 — TASK-025 / lot 5

- PR #150 : CI run #3309 en échec sur HEAD précédent à cause d'une parenthèse fermante manquante dans la substitution de commande de `scripts/restore-check.sh`. Correction appliquée sur la branche PR #150 au commit `a9fca086b9337ebe884632965f3b312a893562ac`. Runs #3310 (push) et #3311 (pull_request) sur ce commit terminés avec succès : `npm ci`, `stamp-sw:check` et `npm test` ; 926 tests réussis, 0 échec, 0 ignoré.
- Revue initiale des gardes de services menée sur `activations`, `monetization`, `agency-subscriptions`, `orders`, `referral`, `referral-journal`, `owner-center` et `stats`. Aucune absence de garde staff confirmée dans les méthodes d'administration examinées. La revue des branches internes et des 96 déclarations reste ouverte.
- Résultat documenté dans `docs/etape-0/MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md` sur la branche `audit/task-025-services-batch-5-2026-12-04`.
- Lot 6 : revue statique complémentaire de `geo`, `reviews`, `alerts`, `site-header`, `home-forms`, `homepage-settings`, `owner-delegations`, `permission-grants`, `rule-exceptions` et `places`. Aucune absence de garde staff confirmée dans les méthodes d'administration examinées ; détails et limites consignés dans la matrice.
- Aucun accès Render/Neon/production, aucun secret, aucune sauvegarde/restauration réelle, aucune migration ni déploiement. Aucune fusion effectuée.

---

# Tâche en cours — TASK-025 / audit des contrôles staff, sauvegardes et notifications

- Agent : ChatGPT, session du 4 décembre 2026.
- Autorisation EXEC-001 active : corrections réversibles, tests et documentation sur branches dédiées ; aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret. Le propriétaire conserve la fusion et la livraison.
- Inventaire de référence : 216 endpoints staff runtime / 215 déclarations statiques ; 119 gardes explicites / 96 déclarations dont le contrôle est délégué aux services. La revue individuelle des 96 appels et la matrice HTTP positive/négative des 216 routes restent incomplètes.
- PR #147 fusionnée par le propriétaire le 04/12/2026 à 00:07 UTC, commit 68724d0acf7404f71627188a90457c7977d09ee9 : refus des alias DNS partageant le même endpoint production, refus fermé si DNS indisponible, isolation des identifiants PostgreSQL.
- PR #148 (newsletter) : correction de libération de réservation après échec de lecture des abonnés ; CI runs #3282 et #3283 réussies ; PR brouillon ouverte, non fusionnée.
- PR #149 (notifications) : libération des réservations de limite e-mail/SMS après échec fournisseur ; tests de reprise e-mail/SMS et plafond de cinq SMS réussis ; CI runs #3286 et #3287 réussies ; PR brouillon ouverte, non fusionnée.
- Branche active : fix/task-025-pin-restore-endpoint-2026-12-04, PR #150 brouillon. Protection complémentaire contre le DNS rebinding/TOCTOU : épingler PGHOSTADDR sur l'IP vérifiée pour la restauration ; ignorer PGHOSTADDR hérité dans les sauvegardes et outils sans connexion DB. Les premières CI ont révélé des défauts dans les fixtures de test, corrigés ; CI du HEAD en cours.
- Aucun test réel de sauvegarde/restauration, aucune connexion Render/Neon/production, aucun secret, aucune migration ni déploiement.
- Prochaine action : terminer la CI de la PR #150, corriger les éventuels échecs, puis poursuivre l'audit des services staff restants et les tests d'accès par rôle.

## Mise à jour courante — 04/12/2026 — TASK-025 / newsletter et notifications
- PR #147 (garde anti-production de la restauration PostgreSQL) fusionnée par le propriétaire dans main ; dernier HEAD de PR 12791f4edba1ea6bab208e3b6769743a5392facf, CI PR run #3272 et push run #3271 réussies (npm ci, stamp-sw:check, npm test).
- Nouveau défaut confirmé : stats.sendNewsletter réserve sent_at avant de lire les abonnés consentants ; une erreur SQL pendant cette lecture laissait la réservation active alors qu'aucun e-mail n'avait été envoyé.
- Correction sur la branche fix/task-025-newsletter-reservation-2026-12-04, PR #148 en brouillon : en cas d'échec de lecture des abonnés, libérer sent_at, enregistrer une erreur non sensible et préserver l'erreur initiale si la libération échoue.
- Tests dédiés dans test/newsletter-send.test.js : libération de réservation et conservation de l'erreur d'origine. Aucun envoi e-mail réel.
- CI PR #148 : à vérifier sur le HEAD final ; PR non fusionnée.
- Niveau A, accord « Continuez » du propriétaire le 04/12/2026 : corrections réversibles, tests et documentation sur branche dédiée uniquement.
- Exclusions : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès Render/Neon/production, aucun secret ni envoi réel.
- Suite : vérifier les erreurs de livraison et les limites/réessais de notifier, puis poursuivre les services de notification/newsletter selon les écarts confirmés.
---
# Tâche en cours — TASK-025 / audit des contrôles de services et délégations staff

- Agent : ChatGPT, session du 3 décembre 2026.
- Statut : lots 1, 2 et 3 fusionnés dans main par le propriétaire. PR #143 (lot 3) fusionnée le 03/12/2026 à 21:23:20 UTC ; commit de fusion `37c987e2030bfb2829fc3b824f9a8af9f8830688`.
- Lot 3 : `stats.broadcastNotification` applique désormais une liste blanche stricte des cibles `ALL`, `STAFF`, `AGENCIES`. Une cible inconnue produit une erreur 400 avant toute requête DB ; la permission `owner.stats` reste obligatoire.
- Tests PR #143 : workflow #3163, job #144605576884 — `npm ci`, `npm run stamp-sw:check` et `npm test` réussis. La sortie de test complète n'a pas été extraite ici ; aucun nombre de tests n'est affirmé.
- PR #143 : https://github.com/bkontao-crypto/Ika-so/pull/143.
- Branche de poursuite documentaire et audit : `audit/task-025-batch-4-2026-12-03`, basée sur le commit de fusion #143.
- Inventaire connu : 216 endpoints runtime / 215 déclarations statiques ; 119 gardes explicites / 96 déclarations où le contrôle est délégué aux services.
- Limites : les 96 déclarations déléguées ne sont pas toutes revues ; les tests HTTP positifs/négatifs exhaustifs des 216 endpoints restent à faire. Recette navigateur/Android, MFA opérationnelle, sauvegarde/restauration jetable et vérifications de production non effectuées.
- Autorisation EXEC-001 : corrections réversibles, tests et documentation sur branche dédiée ; aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret. Le propriétaire garde la fusion et le déploiement.
- Prochaine action : poursuivre l'examen des services appelés par les routes staff restantes, en privilégiant les flux de sauvegarde/restauration, notifications/newsletters et contrôles de rôles ; ajouter des tests de régression ciblés et maintenir les matrices à jour.

---

Branche active : `audit/task-025-batch-2-2026-12-03`
# Tâche en cours — TASK-025 / audit des contrôles de services et délégations staff

- Agent : ChatGPT, session du 3 décembre 2026.
- Autorisation : EXEC-001 active — corrections réversibles, tests et documentation sur branche dédiée ; aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Render/Neon/production, aucun secret.
- Statut : lot 1 fusionné par le propriétaire (PR #141) ; lot 2 corrigé sur branche dédiée. CI du HEAD code `26d58d12108d3db9b2be648c5ce81762975e5425` : 919 tests réussis, 0 échec, 0 ignoré (run #3152).
- Branche de travail : `audit/task-025-batch-2-2026-12-03` ; base : main au commit `91179fbe5aa92f435deef46b8eb39b253f3585be`.
- Lot 1 : `places.createZones` atomique ; six routes partenaires protégées par délégation Owner `partners` + permission `contenu.gerer`. PR #141 fusionnée.
- Lot 2 : modération des avis rendue atomique ; avis inexistant désormais refusé en 404 ; tests de rollback, existence, permissions et audit ajoutés.
- Revue ciblée du lot 2 : geo, advertiser-center, reviews, alerts, site-header, home-forms, homepage-settings, owner-delegations, permission-grants et rule-exceptions.
- Inventaire : 216 endpoints runtime / 215 déclarations statiques ; 119 gardes explicites / 96 contrôles délégués aux services.
- Limites : la revue exhaustive des 96 déclarations et la matrice HTTP positive/négative des 216 endpoints restent ouvertes ; recette navigateur/Android et vérifications production non effectuées.
- Prochaine action : poursuivre l'audit service par service des routes restantes et compléter les tests HTTP par rôle ; ouvrir une PR en brouillon après validation CI documentaire finale.

## Historique— TASK-023 / corrections P0 et statut Agence

Branche active : `feature/task-019-type-compte`
# Tâche en cours

## Mise à jour courante — 03/12/2026 — TASK-019, PR #138
- Statut : implémentation et tests automatisés de la séparation Particulier/Professionnel et rôle métier validés techniquement sur `feature/task-019-type-compte` ; PR #138 ouverte vers `main`, non fusionnée.
- Décision du propriétaire : type de compte `INDIVIDUAL` / `PROFESSIONAL`, rôle métier `BUYER` / `TENANT` / `OWNER` / `AGENCY` / `AGENT` / `BROKER` ; rôles de sécurité inchangés.
- Garde anti-régression : le champ commercial existant `account_type` conserve CLIENT/OWNER/AGENCY ; nouveaux champs `account_kind` et `marketplace_role` séparés ; aucune permission ni droit annonceur accordé par la déclaration.
- Migrations additives 118 et 119 et rollbacks préparés ; migration réelle interdite dans cette tâche. PR #134 ouverte porte la migration 117 : ordre de livraison requis 117 → 118 → 119, puis rebase de #138 sur main à jour. Code, interface et tests unitaires/PostgreSQL ajoutés sur la branche.
- Empreinte Service Worker attendue après le premier contrôle CI : `ika-so-23e1d85871`, écrite dans `public/sw.js` au commit `edb5254355db959df606f9fc5d877dc705a97dc2`.
- CI final : run `47081659234`, job `144166897189`, HEAD `9790cec379bb6934726ef8cf621237e715a8fe14` réussi ; `npm ci` OK, `stamp-sw:check` OK (`ika-so-23e1d85871`), `npm test` : 863 réussis, 0 échec, 0 ignoré. Les échecs précédents étaient dus à l'empreinte SW périmée, corrigée.
- Recette visuelle navigateur/Android et SMS réel restent à faire. Aucun merge, déploiement, exécution de migration réelle, changement Neon/Render ni activation commerciale.

- Statut : Phase 0 — audit initial actualisé ; diagnostic préparé sur la branche documentaire dédiée. Aucune correction applicative ni migration structurelle engagée.
- Base auditée : `main`, commit `d82556bf11af1bc10626335d8d43328f0b8ad6fa` (02/12/2026, 06:24:20 UTC).
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md`.
- CI du commit audité : workflow `46824376638`, job `143265694082`, PostgreSQL 16 ; `npm ci`, `npm run stamp-sw:check`, `npm test` réussis ; 846 tests passés, 0 échec, 0 ignoré.
- PR #118 (TASK-019) est fusionnée le 02/12/2026 à 04:30:53 UTC ; commit de fusion `89e2ef333f0a6f2852ea23677d97b3a22da84199`. Les décisions Client/Propriétaire/Agence fixes et Mali +223 sont présentes dans le code et les documents, mais la recette réelle reste à faire.
- PR #121, #122, #123 et #124 sont également fusionnées ; voir le rapport Phase 0 pour les dates et contrôles.
- Le suivi historique `Important/SUIVI.md` n'avait pas été actualisé depuis le 21/11/2026 ; il est signalé comme écart documentaire et conservé avec son historique.
- Contrôle complémentaire des permissions effectué : migrations 025/065 et test permissions-db.test.js confirment la concordance code/base ; les services de personnalisation du site et de gestion des formulaires contrôlent contenu.gerer ; l'octroi individuel est protégé par permissions.grant et journalisé. Inventaire statique de server/routes/index.js : 215 routes /staff/* (94 GET, 90 POST, 29 PUT, 2 DELETE). Recalcul sur blocs complets : 69 OwnerGate/OwnerModule, 7 requireStaff, 1 requirePermission, 138 requireUser avec contrôle attendu dans le service ; 46 déclarations multilignes. Cartographie détaillée ajoutée dans docs/etape-0/CARTOGRAPHIE_ROUTES_STAFF_ACTUALISEE_2026-12-02.md ; matrice des 138 routes déléguées et des services appelés ajoutée dans docs/etape-0/MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md ; matrice des 77 routes à garde explicite dans docs/etape-0/MATRICE_ROUTES_STAFF_GARDES_EXPLICITES_2026-12-02.md. Les 138 routes déléguées restent à vérifier individuellement. Les contrôles sensibles de sauvegarde, paramètres globaux, journal de sécurité et offres ont des gardes service identifiées ; la matrice exhaustive reste à terminer.
- TASK-019 : le choix Client/Propriétaire/Agence n'est pas transmis à /auth/register ni persisté dans un champ account_type ; il devient display_role au moment de /me/otp. Le code traite volontairement Agence immobilière comme catégorie AGENCY et un test PostgreSQL autorise l'abonnement agence avec ce seul libellé, sans approbation de demande. C'est une règle métier actuelle à confirmer, pas une faille démontrée. Les interrupteurs commerciaux restent OFF selon le dernier état connu.
- Écart métier/droits supplémentaire : la matrice des droits autorise MODERATOR à restreindre un compte et ROLE_PERMISSIONS lui donne moderation.restrict, mais POST /staff/accounts/:id/status exige aussi le module Owner `users`, auquel un MODERATOR n'a pas accès. Le service est correctement protégé par permission, mais la garde de route bloque le rôle prévu. Correction de code en attente de validation.
- Risque Superadmin critique approfondi : un compte SUPERADMIN sans emplacement conserve ses droits car les gardes vérifient staff_role. Si un surplus historique existe, moderation.setStaffRole peut rétrograder successivement les deux titulaires de slots (elle protège le dernier compte, pas le dernier slot), laissant le compte sans slot seul Superadmin actif. Aucun test ne couvre ce scénario. Aucune donnée réelle n'a été consultée.
- Risque MFA confirmé : si mfa_required=true en base et que MFA_ENCRYPTION_KEY est absente/retirée, staffGate laisse passer (fail-open) ; le démarrage et preflight n'imposent pas la clé. Aucun test de ce scénario ; configuration production non vérifiée.
- Nouveau risque P0-19 : requireOwnerGate autorise MODERATOR sur les modules trust/payments, tandis que premium-requests.js ne vérifie aucune permission sur ses méthodes staff et star-badge.js laisse ses actions staff sans garde (ou avec requireStaff au seuil MODERATOR). Un modérateur peut donc atteindre les décisions Premium, le suivi des remboursements, les réglages/décisions/révocations du badge Étoile et les pièces. Le hub /staff/requests-hub lui expose aussi les demandes annonceur et Premium (noms/e-mails, types, statuts, durée/paiement et étapes) par le même filtre permissif ; les notifications de ces modules peuvent aussi lui être envoyées. La matrice réserve ces actions à ADMIN délégué/SUPERADMIN. Aucune correction applicative effectuée ; tests HTTP par rôle absents.
- Analytique : visitor_id/session_id/country_code sont volontairement nuls en attente d'avis juridique/APDP ; les événements anonymes restent collectés même en cas de refus de consentement, sauf DNT/GPC ou interrupteur OFF. server/config.js active l'analytique par défaut sauf ANALYTICS_ENABLED=false ; ARCHITECTURE_ANALYTICS.md le précise dans son avertissement, mais garde les anciennes formulations dans le tableau et le corps.
- Stockage et pièces : parseStoredDataUrl vérifie les signatures binaires et limite les fichiers à 2 Mo ; stored_files est en PostgreSQL ; la route média applique les règles de visibilité et le cache privé no-store ; viewProof et viewDocument exigent le personnel habilité et journalisent l'ouverture. Recette dynamique des refus et fuites non exécutée.
- Conservation : ika_proofs 90 jours après décision ; pièces annonceur 1 an renouvelable, purge manuelle par scripts/retention.mjs ; badge Étoile retentionDays=0 par défaut (suppression manuelle). Les durées sont à valider par juriste malien ; aucune purge/simulation exécutée.
- Paiements : fake refusé en production ; CinetPay/PayDunya exigent clés et HTTPS, webhooks vérifiés chez le fournisseur, dédoublonnés et traités en transaction avec contrôle montant ; remboursements gardés et journalisés. Les tests d'intégration utilisent le fake ; aucun test dédié des adaptateurs checkout CinetPay/PayDunya n'a été retrouvé et aucun fournisseur réel n'a été testé.
- Sauvegarde/restauration : scripts présents ; restore-check.sh ne valide pas l'identité du cluster jetable avant de créer une base temporaire, et ne compare pas les volumes de données métier, justificatifs et médias. Aucun script n'a été exécuté.
- Limites : aucune lecture de base de production, aucune lecture/modification Render/Neon, aucun SMS ou paiement réel, aucun déploiement.
- Garde-fous : pas de fusion, déploiement, migration réelle, changement de paramètres ou activation commerciale sans autorisation distincte.
- PR #125 : fusionnée dans main le 02/12/2026 à 07:15:08 UTC par le compte GitHub bkontao-crypto (action non effectuée par l'assistant). La fusion concerne uniquement 7 fichiers de documentation ; commit de fusion `ebe08fc0c7a33fdfd73967e3212929a728194699`.
- PR #128 : fusionnée dans main le 02/12/2026 à 07:43 UTC par le compte GitHub bkontao-crypto (non effectuée par l'assistant), commit `4cac64495347b1ec2bb3d01c46a28457a22e5033`, documentation uniquement.
- Branche de poursuite : `audit/phase-0-owner-delegations-2026-12-02`, PR #130 en brouillon. Matrices disponibles : 138 routes à garde déléguée et 77 routes à garde explicite. Revue complémentaire de 23 services effectuée par lecture ciblée : gardes `moderation.*`, `trust.*`, `contenu.gerer`, `permissions.grant`, `economie.*`, `analytics.read`, `owner.stats` et `requireStaff(SUPERADMIN)` confirmées sur les méthodes examinées. Les 138 appels ne sont pas encore tous vérifiés individuellement. Les routes de réglages Superadmin exigent explicitement le rôle SUPERADMIN dans le routeur.
- CI PR #130 : runs 46836783170, 46837254397, 46837821737, 46837985074, 46838781727 et 46839165612 terminés avec succès. Le head `49980b98a023bd1f6ac886e31ad5e3286347fb81` est couvert par le run 46839282826, en cours au dernier contrôle.
- Prochaine étape : terminer l'audit des services, sauvegardes/restauration, MFA et tests d'accès, puis présenter le diagnostic au propriétaire ; Phase 1 et tout changement structurel attendent la validation explicite.

# Tâche en cours — TASK-023 / corrections P0 IKA SÔ

- Agent : ChatGPT (session du 2 décembre 2026).
- Statut actualisé au 03/12/2026 : CORRECTIONS P0 FUSIONNÉES — PR #134 fusionnée par le propriétaire dans `main` le 03/12/2026 à 12:22:03 UTC (commit de fusion `c9fbe42fb85378f72c1b478e2a210b2087142fca`). CI post-fusion push #2842 : succès. Recette réelle et clôture métier/QA non acquises.
- Branche de développement fusionnée : `fix/p0-security-2026-12-02` ; PR #134 : https://github.com/bkontao-crypto/Ika-so/pull/134. Branche documentaire de synchronisation : `docs/sync-security-status-2026-12-03`.
- Autorisation : décision explicite du propriétaire du 2 décembre 2026 : Option C pour les comptes Agence, mise à jour du cahier et du suivi, poursuite des corrections déjà autorisées, sans fusion ni déploiement.
- Règle Option C : le rôle affiché « Agence immobilière » ne suffit pas. La catégorie commerciale AGENCY exige une demande Agence approuvée ET un justificatif accepté/enregistré côté serveur. Tant que l'une des conditions manque, le compte reste « Agence — En attente de vérification » et les fonctions professionnelles AGENCY sont refusées.
- Périmètre actif : corrections P0 de sécurité déjà autorisées ; cahier des charges et ordonnance ; suivi et registres ; cohérence des états visibles Agence ; tests associés.
- Corrections présentes dans la PR : garde Owner contre MODERATOR hors moderation ; gardes Premium et Badge Étoile par rôle/permission ; droits financiers sensibles non délégables ; protection des emplacements Superadmin ; MFA fail-closed ; garde-fous du script de restauration ; migration additive 117 préparée.
- Complément UI : public/js/agency-application-state.js, public/js/pages/advertiser-apply.js, test/agency-application-state.test.js. L'écran distingue une demande approuvée sans RCCM accepté, un RCCM accepté sans approbation et le statut « Agence vérifiée » après double validation.
- Niveau d'autonomie : C, car une migration est incluse dans la PR. Migration 117 non exécutée ; aucun déploiement de migration autorisé.
- Exclusions strictes : aucune fusion ; aucun déploiement ; aucune exécution de migration réelle ; aucun accès/changement Neon, Render ou production ; aucune activation commerciale ; aucune opération réelle de sauvegarde/restauration.
- CI : workflow #2471 réussi sur le commit de code/tests bee4940f227f4e20278e1764f1ac03324a28f0d7 (861 tests). Ce résultat ne couvre pas les commits UI/tests ajoutés ensuite. Vérifier le workflow du head courant avant toute conclusion.
- À poursuivre : vérifier la CI du dernier head ; achever la matrice HTTP des 215 routes staff ; confirmer les états d'accès historiques Superadmin ; vérifier la présence opérationnelle de MFA_ENCRYPTION_KEY sans consulter de secrets ; préparer la recette navigateur/Android et la restauration jetable. Les validations APDP/juridiques restent hors de cette tâche.

## Mise à jour P0-05 — extension des gardes Agence (02/12/2026)
- Les formules et abonnements agence sont refusés si la catégorie AGENCY n'est pas calculée côté serveur après double validation.
- L'import professionnel CSV/XLSX vérifie maintenant aussi la catégorie AGENCY ; l'interface ne peut pas contourner ce contrôle. Le test HTTP couvre les routes /me/agency-plans et /me/import.
- Un nouveau dépôt RCCM efface le statut de vérification précédent jusqu'à examen ; seul le justificatif le plus récent peut être accepté pour rétablir la vérification. Tests dédiés de remplacement et d'ordre des pièces ajoutés.
- Les demandes AGENCE ne peuvent être approuvées qu'avec trust.agency_badge et agency_verified_at non nul ; les MODERATOR restent exclus de cette décision.
- CI sur le head avant cette mise à jour documentaire : deux exécutions du workflow tests en cours. Consulter le résultat final avant de déclarer la correction vérifiée.
- Reste : revue des autres usages de display_role, tests HTTP plus larges sur les routes staff, recette navigateur/Android ; aucune fusion, aucun déploiement, aucune base réelle touchée.

## Extension de l'audit Option C — usages indirects du statut Agence
- Les services d'annuaire, de profil public, de fiches annonces, de SEO, de contact centralisé et de statistiques n'affichent plus le badge ou le nom d'agence vérifiée sur la seule présence de agency_verified_at : la demande AGENCE approuvée est également requise.
- Le centre de contrôle Premium et les exceptions de certification utilisent le statut Agence complet ; les demandes Premium ne peuvent plus déclarer accountType=AGENCY sans catégorie AGENCY validée. Le formulaire masque cette option tant que le compte n'est pas validé.
- Le tableau de bord Agence distingue un RCCM accepté d'une demande Agence encore en attente ; le profil/session expose un état de vérification explicite.
- Tests ciblés ajoutés/ajustés pour le répertoire public et le parcours Premium. Le contrôle complet des 215 routes staff et la recette navigateur/Android restent à faire.
- Le cache service worker doit être recalculé après les changements des fichiers publics ; CI du nouveau head à contrôler avant toute déclaration de réussite.


## Complément de correction — statut Agence dérivé (02/12/2026)
- Défaut corrigé dans advertiser-center.access : variables de statut auparavant non définies ; calcul désormais explicite à partir de l'acceptation RCCM et de l'approbation de la dernière demande Agence.
- La certification Premium ne reçoit plus un fait AGENCY_RCCM vrai sur la seule présence du justificatif si la demande Agence n'est pas approuvée.
- Les profils publics et rapports statistiques appliquent la même double validation au badge, au nom commercial et aux indicateurs agencyVerified.
- Helper partagé : server/lib/account-category.js / isAgencyVerified. Tests : test/account-category.test.js et test/advertiser-center.test.js.
- Head 21b846528441c9f052630617edb43556e952b703 : CI #2641 et #2642 ont passé npm ci + stamp-sw:check ; npm test en cours au dernier contrôle. Cache SW recalculé : ika-so-4f09138bea.
- À vérifier après CI : tests complets, matrice 215 routes, recette navigateur/Android et contrôles externes déjà listés ci-dessus.

## Précision P0-05 — priorité du dossier le plus récent
- La dernière demande AGENCE fait foi ; une demande plus récente en attente ou refusée neutralise l'ancienne approbation.
- Les badges, noms commerciaux publics, annuaire/SEO, profils, contact centralisé et accès Premium utilisent maintenant ce statut complet.


## Extension — révocation des avantages Agence et validation Premium
- benefitsFor() vérifie la catégorie AGENCY et retourne {} pour un compte non AGENCY ; la perte de la dernière approbation Agence retire ainsi les avantages historiques sans bloquer les parcours de publication standard qui consultent ce helper.
- Le test PostgreSQL TASK-016 couvre cette révocation. Les tests Premium ont été alignés sur le critère AGENCY doublement validé et sur la condition téléphonique configurable phoneConfirmedForPremium avec exception autorisée.
- CI #2642 sur le head antérieur 21b846 : 5 échecs détectés ; corrections des causes identifiées présentes dans la branche. CI #2657/#2658 sur 2ab52 : npm ci + stamp-sw:check réussis, npm test en cours ; le head 548906927f22d27b00a8201ce77481bd51d9816a doit encore être validé.


## Extension — garde des routes de modération des comptes
- GET /staff/accounts et POST /staff/accounts/:id/status sont alignées sur requireOwnerGate(moderation), conformément aux permissions de service moderation.review et moderation.restrict ; l'ancien module users bloquait le rôle MODERATOR malgré les droits de modération définis.
- Tests HTTP : USER refusé ; MODERATOR autorisé ; ADMIN sans délégation moderation refusé ; ADMIN délégué et SUPERADMIN autorisés.
- Matrices de routes explicites/cartographie actualisées ; total inventorié : 215 routes.
- CI #2683 déclenchée sur le head 141c27bae0f2419c5a70f7de95c15bf9738fc35c, état initial queued. Attendre résultat complet avant validation.


## Extension — affichage du statut Agence dans Mon profil
- public/js/pages/account.js affiche le statut serveur DECLARED / PENDING_DOCUMENTS / PENDING_APPROVAL / REJECTED / VERIFIED. Le titre « Agence vérifiée » n'est plus utilisé pour les comptes non validés.
- L'écran explique que les fonctions professionnelles restent bloquées jusqu'à la double validation et ne propose l'envoi du RCCM que si aucun justificatif accepté n'est enregistré.
- Recette navigateur/Android non faite. Le service worker a été restampé (ika-so-46503ffc6d) car account.js fait partie du shell ; vérifier la CI du dernier commit.

## P0-19 — extension de la couverture HTTP
- Tests ajoutés pour les documents privés Agence et Star Badge, la blacklist et le module utilisateurs ; rôles testés : USER, MODERATOR, ADMIN sans délégation, ADMIN avec délégation ciblée et SUPERADMIN.
- Les tests P0 existants couvrent les routes Premium, paiements/remboursements, Requests Hub, notifications et Star Badge.
- La matrice complète des 215 routes staff reste ouverte ; aucune fusion ni aucun déploiement.
- Contrôle de cohérence documentaire ajouté : le nom légal de l'agence est obligatoire dans la demande et doit correspondre au nom validé sur le RCCM ; tests de soumission et d'approbation adaptés.
- Arbitrage métier distinct en attente : la suspension de l'ancienne vérification dès le dépôt d'un nouveau RCCM est une mesure conservatoire présente sur la branche, mais non approuvée séparément ; confirmer ce point avant fusion.

## CI confirmé — dernier head de code (02/12/2026)
- Commit testé : `c528bad3f85f9e4cb749c7992699080eaa56162a`.
- Workflow push #2762 : `npm ci` réussi, `stamp-sw:check` réussi, **885 tests réussis, 0 échec**.
- Workflow pull_request #2763 : mêmes résultats, **885 tests réussis, 0 échec**.
- Ce head correspond à la tête de la PR #134 au dernier contrôle ; PR toujours en brouillon, non fusionnée. Aucun déploiement ni changement de production.
Branche historique : `audit/phase-0-staff-routes-2026-12-03`


## Synchronisation de statut — 03/12/2026 (contrôle GitHub)
- PR #134 (corrections P0 sécurité / Option C Agence) : **fusionnée** dans `main` le 03/12/2026 à 12:22:03 UTC ; commit de fusion `c9fbe42fb85378f72c1b478e2a210b2087142fca`. 
- CI du commit de fusion : workflow `tests`, run push #2842 (`47104967268`) terminé avec conclusion `success`. Le workflow PR #134 sur son HEAD `c6453a56203b6714e616e62472edb3491fac3174` est également terminé avec succès (run #2840 push et #2841 pull_request). Les métadonnées consultées ne fournissent pas le nombre détaillé de tests exécutés : aucun total n'est affirmé ici.
- PR #137 (uniformisation des icônes de récupération de mot de passe) : fusionnée dans `main` le 03/12/2026 à 03:16:57 UTC ; commit de fusion `ac44786c61ed71fee3a85ab8eaae0b39254aec99`.
- Cette synchronisation documentaire ne vaut pas recette navigateur/Android, validation des paramètres Render/MFA, vérification APDP, restauration réelle sur base jetable ni validation juridique du RCCM. La migration 117 reste à vérifier dans l'environnement cible avant toute exécution ; aucune migration réelle ni action Render/Neon n'a été effectuée par cette mise à jour.
- Les mentions antérieures « PR #134 en brouillon / non fusionnée » dans l'historique ci-dessus décrivent l'état au moment de leur rédaction et sont supersédées par la présente mise à jour.


## TASK-024 — Audit approfondi des routes staff (03/12/2026)
- Branche : `audit/phase-0-staff-routes-2026-12-03` ; PR #140 en brouillon.
- Inventaire confirmé : 216 endpoints runtime `/staff/*` (95 GET, 90 POST, 29 PUT, 2 DELETE), générés par 215 déclarations statiques ; 91 déclarations ont une garde explicite et 124 délèguent la permission métier au service (139 endpoints runtime dans cette dernière catégorie à cause de la boucle CSV/PDF).
- Renforcement des tests : cardinalité exacte 216 endpoints runtime et 215 blocs statiques ; toutes les routes sans session doivent retourner 401 sans atteindre un service ; pour les routes dont l'autorisation est dans le service, chaque appel métier identifié avec l'identité de l'acteur doit disposer de sa propre garde (au lieu de la règle précédente « au moins un appel protégé »).
- Correction de moindre privilège : `GET /staff/accounts` expose nom, téléphone, rang et statut ; il exige désormais le module `users` délégué et le rang ADMIN minimum. Les MODERATOR ne lisent plus le répertoire complet. La route distincte de sanction reste dans le module `moderation` et conserve le contrôle du rang cible.
- Tests HTTP et service actualisés ; CI du dernier HEAD en cours au dernier contrôle. Aucun merge, déploiement ou accès production.
- Restent : tests par rôle des 216 endpoints (la couverture actuelle reste ciblée), revue des modules Owner incohérents, MFA/slots historiques et restauration jetable.
- P0-21 : quatre API GET `/staff/stats/*` qui n'appliquaient que `requireUser` sont désormais soumises à `requireOwnerModule(report)` ; les tests couvrent les refus ADMIN sans délégation et l'accès ADMIN délégué/SUPERADMIN. `POST /staff/stats/weights` reste SUPERADMIN-only.
- Module `alerts` séparé de `moderation` : accès aux alertes programmées et plans de boost par délégation explicite ; modification des plans globaux réservée au SUPERADMIN. Test HTTP par rôle ajouté.
- P0-17 corrigé sur branche : `ownerDelegations.accessFor` exige ADMIN ; MODERATOR reçoit 403 sur `/staff/owner/access`, tout en conservant `ownerDelegations.gate` pour les routes de modération hors Owner Center.
- Option A implémentée côté code : `ROLE_PERMISSIONS.ADMIN` n'hérite plus des permissions `ADMIN_GRANTABLE` ; migration additive 118 + rollback préparés pour retirer les lignes de rôle ADMIN. Aucune migration réelle exécutée.
- Option A : `ROLE_PERMISSIONS.ADMIN` ne donne plus les permissions administratives sensibles par défaut ; migration 118 et rollback préparés, non exécutés. Tests DB/service adaptés.
- Audit des routes : 112 déclarations à garde explicite et 103 à contrôle service (215 déclarations statiques / 216 endpoints runtime). PR #140, HEAD `294d8bafb2a1e3d418f20dc005cb3eef3f3caf70`; CI push #2992 en cours, pull_request #2993 en attente.
- Contrôles ajoutés : audit.read pour le journal, module rules pour lecture des conditions officielles, module alerts distinct, requireTrustAccess pour preuves, filtrage des pièces AGENCE par trust.agency_badge.

- Autorisation EXEC-001 active : corrections réversibles et tests autorisés sur branche dédiée ; aucun merge, déploiement, migration réelle ou accès production.
- P0-16 traité sur la branche : Owner Center délégué opérationnel avec `analytics.read` pour lectures, `audit.read` pour journal, `contenu.gerer` pour pipeline/campagnes et `moderation.review` pour réclamations/visites/incidents ; module requis au niveau route. Les réglages globaux restent Superadmin-only.
- Inventaire recalculé après ajout des gardes Owner Center : 112 routes à garde explicite et 103 à contrôle service (215 déclarations / 216 endpoints runtime).

Base historique : `main`


## Lot sauvegardes — protection des identifiants PostgreSQL (03/12/2026)
- Branche : `audit/task-025-backup-credentials-2026-12-03`.
- Défaut traité : `backup.sh` et `restore-check.sh` transmettaient les URL PostgreSQL complètes en arguments à `pg_dump` / `psql` / `pg_restore`, exposant potentiellement les identifiants dans la liste des processus.
- Correction : décomposition de l'URL via Python sur stdin, puis variables d'environnement libpq `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD`, `PGDATABASE` et paramètres TLS ; les URL complètes sont retirées de l'environnement après extraction. Les commandes ne reçoivent plus le mot de passe dans leurs arguments.
- Test ajouté : vérifie que les arguments enregistrés des commandes de restauration ne contiennent ni le mot de passe de test ni l'hôte de connexion.
- CI à confirmer ; aucune sauvegarde ni restauration réelle exécutée. La validation reste sur fixtures simulées et pipeline CI.
- Aucun secret réel, aucune base Render/Neon/production consultée ou modifiée ; aucune fusion ni aucun déploiement.


## Synchronisation — PR #145 et nouveau contrôle de restauration (03/12/2026)
- PR #145 — protection des URL PostgreSQL dans les scripts de sauvegarde/restauration : fusionnée par le propriétaire le 03/12/2026 à 22:39:54 UTC ; merge commit `78d6c43d03487b2a104f5424c72bbbb9cd14eb8b`.
- CI du HEAD de PR #145 : 923 tests réussis, 0 échec ; contrôle `stamp-sw:check` réussi. CI du commit de fusion #47219730678 : 923 tests réussis, 0 échec ; contrôle `stamp-sw:check` réussi.
- Revue post-fusion : détection d'une propagation inutile des variables PG* vers `age`, `sha256sum` et `pg_restore --list` dans `restore-check.sh`.
- Correction isolée sur la branche `audit/task-025-restore-env-isolation-2026-12-03`, PR #146 en brouillon ; CI en cours au dernier contrôle.
- Les variables PG* sont maintenant retirées pour les utilitaires non connectés ; elles restent uniquement pour `psql` et le `pg_restore` qui doit se connecter à la base temporaire.
- Aucune sauvegarde/restauration réelle effectuée ; aucun secret réel ni environnement Render/Neon/production consulté ou modifié ; aucun déploiement.
- Suite : attendre CI #146, poursuivre les tests de restauration isolée et compléter la revue des volumes/objets sauvegardés. Le propriétaire garde la fusion et le déploiement.


## Synchronisation — PR #146 et garde anti-production (03/12/2026)
- PR #146 est fusionnée dans `main` par le propriétaire ; commit de fusion `beb5518cbece4f3af398b866720c28c59d1ecd4e`. La correction conserve les variables PG* uniquement pour les commandes PostgreSQL et les retire des utilitaires non connectés.
- Revue complémentaire de `scripts/restore-check.sh` : le refus du serveur de production comparait les noms DNS, mais ne détectait pas deux noms différents résolvant vers le même couple adresse IP/port.
- Correction préparée sur la branche dédiée `audit/task-025-restore-endpoint-guard-2026-12-03` : comparaison des points de terminaison résolus pour le serveur de test et celui de production ; arrêt sûr si DNS ne peut pas être vérifié ; tests simulés d'alias DNS et d'échec DNS.
- CI de cette nouvelle correction : à contrôler sur la PR avant toute validation. Aucun accès réel à Render/Neon/production, aucun secret consulté, aucune sauvegarde/restauration réelle, aucun déploiement.
- Autorisation EXEC-001 : correction réversible et tests sur branche dédiée uniquement ; fusion et déploiement réservés au propriétaire.


## Synchronisation — PR #147 / garde de restauration (03/12/2026)
- PR #146 est fusionnée dans `main` par le propriétaire (merge commit `beb5518cbece4f3af398b866720c28c59d1ecd4e`) ; l'isolation des variables PG* des utilitaires non connectés est intégrée.
- Revue complémentaire : les noms DNS de test et de production pouvaient être différents tout en pointant vers le même couple IP/port ; les processus Python héritaient aussi inutilement des URL contenant les mots de passe ; `pg_restore --list` de sauvegarde recevait encore les variables libpq.
- Corrections sur la branche `audit/task-025-restore-endpoint-guard-2026-12-03`, PR #147 en brouillon : comparaison IP/port résolus et refus fermé si DNS échoue ; URL PostgreSQL transmises via stdin après retrait de l'environnement exporté ; variables PG* retirées avant les outils non connectés ; `DATABASE_URL` retirée avant les commandes de préparation de sauvegarde.
- Tests ajoutés : alias DNS, DNS indisponible, absence d'URL/PG* dans les processus Python, `pg_dump` avec identifiants et `pg_restore --list` sans mot de passe. README et Important synchronisés, y compris l'exemple `RESTORE_TEST_PRODUCTION_URL`.
- CI du dernier HEAD : en cours au dernier contrôle ; attendre le résultat final avant toute validation. 
- Aucun accès Render/Neon/production, aucun secret réel, aucune sauvegarde/restauration réelle, aucune migration ni aucun déploiement. EXEC-001 reste limité aux corrections réversibles et tests sur branche dédiée ; fusion réservée au propriétaire.


## Régularisation des branches et PR TASK-025 — 05/12/2026
- Base de régularisation : `main` au commit `ca4953d36dc5db835cdac645184082de4abb3594`.
- E09 : ancienne PR #153 remplacée et fermée ; ancienne PR #154 fermée car elle réutilisait la migration 121 en collision avec le lot newsletter. Correctif reconstruit dans la PR #174, branche `fix/task-025-e09-append-only-reconciled-2026-12-05`, migration additive 132, rollback non destructif, test PostgreSQL protégé par `DATABASE_URL_TEST`. CI push #3846 réussie (`npm ci`, `stamp-sw:check`, `npm test`).
- Trust/modération : PR #155 retenue comme source la plus complète ; PR #156 redondante fermée. Correctif reconstruit depuis main dans la PR #175, branche `fix/task-025-trust-moderation-atomic-reconciled-2026-12-05`, sans écraser les documents partagés. CI push #3849 en cours au dernier contrôle ; résultat final à confirmer.
- PR #153, #154, #155 et #156 sont fermées comme versions remplacées ; leurs branches historiques sont conservées. Aucune branche supprimée.
- Les documents partagés sont synchronisés dans un lot documentaire dédié ; les PR de code ne doivent plus modifier simultanément CURRENT_TASK.md, LIVE.md et Important/SUIVI.md.
- Aucun merge dans main, aucun déploiement, aucune migration réelle ni accès Render/Neon/production.


## Régularisation complémentaire — newsletter et notifications (05/12/2026)
- Newsletter : PR #177 remplace les PR #160, #161 et #162. Les lots livraison, historique de consentement et traitement par paquets de 500 sont réunis dans une branche propre depuis main. Migrations 121/122 vérifiées libres sur la base de départ. CI à contrôler.
- Notifications : PR #178 remplace les PR #163 et #164. Le portefeuille prépayé est combiné à l'isolation des canaux, à la journalisation sans données personnelles et au maintien des limites anti-doublon. Migration 123 vérifiée libre sur la base de départ. Les modifications main de `public/js/owner/main.js` et `server/services/payments.js` ont été réintégrées. CI à contrôler.
- PR #160/#161/#162/#163/#164 fermées comme versions remplacées ; branches historiques conservées.
- PR #174 (E09), #175 (Trust/modération), #176 (suivi documentaire), #177 (newsletter), #178 (notifications) restent des PR brouillon ouvertes, non fusionnées.


## Orphelines et doublons — contrôle complémentaire (05/12/2026)
- `feature/delegations-premium-plafond` : reprise dans PR #179 ; collision historique 096 résolue par migration 124.
- `fix/contact-annonce-boutons` : fonctionnel déjà présent dans main (route `listings.ownerOf`, méthode `ownerOf`, test `listing-contact-route.test.js`) ; branche historique redondante, non supprimée.
- `feature/task-011-service-repartition` : branche historique obsolète. TASK-011 étapes 1 à 4 sont déjà intégrées dans `main` : moteur de répartition, migration 107, migration 108 de bénéficiaires, journal, routes, écran Owner Center et tests. La migration 108 historique de cette branche n'est pas à reprendre (le numéro 108 est déjà utilisé). Aucun portage nécessaire.
- `fix/premium-regles-metier` : branche ancienne non fusionnable en bloc. Reprise sélective des vrais écarts dans PR #181 : remboursement Premium à l'étape 2, exception téléphone cohérente entre API et écrans, prix CinetPay, sécurisation HTML du reçu. Aucun paiement ou remboursement externe déclenché.
- `securite/deux-superadmin` : ancien garde-fou par simple comptage ; le modèle actuel utilise des emplacements `superadmin_slot` dédiés. Branche considérée comme dépassée, non intégrée.
- `audit/phase-0-service-review-2026-12-02`, `audit/task-025-services-batch-5-reprise-2026-12-05`, `docs/regles-metier-badge-etoile` : branches documentaires uniquement, anciennes et en retard ; ne pas fusionner leurs fichiers de suivi concurrents.
- `feature/whatsapp-messagerie` et `feature/whatsapp-messagerie-v2` : même SHA de tête ; doublon exact constaté, branches conservées.
- 37 branches précédemment classées « déjà intégrées à main » restent candidates au nettoyage ; aucune suppression exécutée sans autorisation.
- CI confirmée : #174 (932 tests), #176 (documentation), #179, #181 (959 tests), #182 (965 tests) et #183 (965 tests) vertes. #178 fusionnée par le propriétaire. #175 fermée et remplacée par #182 ; #177 fermée et remplacée par #183. #169 : service worker nettoyé et empreinte recalculée, tests en cours.


## Dernière vérification des branches d'audit et de sécurité — 05/12/2026
- `audit/phase-0-service-review-2026-12-02` : sa seule différence utile actualise le statut de PR #125 ; cette PR est déjà fusionnée dans `main`. Branche redondante.
- `audit/task-025-services-batch-5-reprise-2026-12-05` : trois fichiers de documentation seulement, aucun code. PR #151 est fermée. Les éléments de matrice sont à conserver dans les documents de référence, pas à fusionner depuis cette branche ancienne.
- `docs/regles-metier-badge-etoile` : ancien audit du 26/11 non repris tel quel. Il est dépassé par `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md` déjà dans `main`, qui reprend les risques de conservation et de contrôle d'accès du badge Étoile.
- `securite/deux-superadmin` : ancien comptage de deux rôles, remplacé dans `main` par les emplacements exclusifs `PRINCIPAL` / `SECONDARY` et leur protection.
- `feature/whatsapp-messagerie` et `feature/whatsapp-messagerie-v2` : même SHA, zéro commit en avance sur `main`, branches redondantes.
- Les branches historiques sont conservées pour traçabilité ; aucune suppression exécutée.
