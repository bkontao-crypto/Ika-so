# Carte de relais — IKA SÔ

## Mission active — TASK-024 / audit approfondi des routes staff (03/12/2026)
- Branche audit/phase-0-staff-routes-2026-12-03, PR #140 : https://github.com/bkontao-crypto/Ika-so/pull/140 (brouillon, non fusionnée).
- HEAD validé : 0d563e6fd3b5eb721ffcac25f3f753ef12c0241f. CI pull_request #3078 / run 47185084636 : 901 tests passés, 0 échec, 0 ignoré ; npm ci et stamp-sw:check réussis.
- Inventaire : 216 endpoints runtime, 215 déclarations statiques ; 113 gardes explicites et 102 contrôles au niveau service.
- Points corrigés : contrôles du Owner Center délégué, séparation des modules alerts/rules/moderation/trust, permission ADMIN Option A, API stats/report, pondérations SUPERADMIN-only, accès au répertoire comptes ADMIN/users, matrice statique par appel de service.
- MFA fail-closed et slots Superadmin couverts par tests PostgreSQL ; configuration Render et données Neon non consultées.
- Restent : couverture HTTP exhaustive par rôle, recette navigateur/Android, contrôle opérationnel MFA sans lecture du secret, migration 118 réelle après autorisation, restauration jetable et validations APDP/juridiques.
- Garde-fous : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement production. Le propriétaire conserve la fusion et le déploiement.

- Statut actualisé au 03/12/2026 : TASK-023 / corrections P0 — PR #134 FUSIONNÉE dans `main` le 03/12/2026 à 12:22:03 UTC (merge `c9fbe42fb85378f72c1b478e2a210b2087142fca`), CI post-fusion push #2842 réussie. Recettes externes et contrôles restants non clos.
- Option C Agence : statut professionnel uniquement après approbation de la dernière demande et acceptation du justificatif le plus récent, contrôlées côté serveur.
- Corrections P0 : cloisonnement Premium/Badge Étoile, permissions financières non délégables, protection slots Superadmin, MFA fail-closed, restauration protégée, migration 117 préparée mais non exécutée.
- P0-05 : double validation appliquée aux abonnements, avantages, imports, contacts, profils publics, statistiques, centre Premium et annuaire. La suspension de l'ancienne preuve lors d'un nouveau dépôt RCCM est une mesure conservatoire en attente d'arbitrage propriétaire avant fusion.
- Mon profil affiche maintenant le vrai état Agence (déclarée, pièces attendues, demande en cours, refusée, vérifiée) et ne présente plus le titre « Agence vérifiée » à un compte non vérifié.
- Routes de modération comptes alignées sur le module moderation ; tests HTTP couvrent USER, MODERATOR, ADMIN sans délégation, ADMIN délégué et SUPERADMIN.
- Branche fusionnée : `fix/p0-security-2026-12-02` ; PR #134 : https://github.com/bkontao-crypto/Ika-so/pull/134.
- Dernier commit code : 3b21fca2743f761d9e9b28c3fdc00c83c10b4798. Le service worker a été restampé après le changement de account.js : ika-so-46503ffc6d. Une nouvelle CI doit confirmer stamp-sw:check et npm test sur le head courant.
- Restent ouverts : matrice HTTP exhaustive des 215 routes staff ; revue des Superadmin historiques ; contrôle opérationnel MFA_ENCRYPTION_KEY sans lecture de secret ; APDP P0-07 ; restauration réelle sur instance jetable ; recette navigateur/Android.
- Garde-fous : aucune fusion, aucun déploiement, aucune migration réelle, aucun accès/changement Neon, Render ou production. L'utilisateur conserve la fusion et le déploiement.

## Complément P0-05 / P0-19 — 02/12/2026
- Option C étendue aux accès indirects : import CSV/XLSX, type AGENCY des demandes Premium, centre de contrôle, certification, profils et badges publics, fiches annonces, annuaire/SEO et règles de contact utilisent la dernière demande AGENCE + RCCM accepté.
- Le dépôt d'un nouveau RCCM retire l'ancien marqueur de vérification ; seul le justificatif le plus récent peut le rétablir. La lecture des RCCM AGENCE exige le module agencies, la revue générale et le droit trust.agency_badge au niveau service.
- Tests HTTP ciblés ajoutés pour les documents privés, la blacklist et le module utilisateurs ; la matrice exhaustive des 215 routes staff reste ouverte.
- Les workflows CI du head contenant les derniers tests sont en cours ; vérifier leurs résultats avant de considérer ces lots validés. PR #134 reste brouillon, sans merge ni déploiement.

- Statut : Phase 0 — audit initial actualisé, documentation seulement ; aucune modification du code applicatif.
- Base auditée : commit `d82556bf11af1bc10626335d8d43328f0b8ad6fa` sur `main`, le 02/12/2026 à 06:24:20 UTC.
- Rapport détaillé : `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md`.
- CI de la base auditée : workflow `46824376638`, job `143265694082`, PostgreSQL 16 ; `npm ci`, `stamp-sw:check`, `npm test` réussis ; 846 pass, 0 fail, 0 skipped.
- PR #118 (TASK-019) fusionnée à 04:30:53 UTC ; commit de fusion `89e2ef333f0a6f2852ea23677d97b3a22da84199`. PR #121, #122, #123 et #124 également fusionnées.
- Inventaire GitHub : 1 033 chemins suivis, 420 fichiers JS, 220 fichiers SQL, 116 migrations, 158 fichiers de tests.
- Écarts principaux : contrôle exhaustif des routes /staff/* à finir ; un ancien SUPERADMIN sans emplacement peut conserver les droits selon les gardes actuelles ; la porte MFA est contournée si MFA_ENCRYPTION_KEY manque ; restore-check.sh ne vérifie pas techniquement l'identité de la cible jetable ni les volumes de données restaurées ; le choix Client/Propriétaire/Agence n'est pas stocké dans un champ account_type ; display_role est écrit avant validation OTP et la catégorie AGENCY est dérivée sans exigence d'approbation agence ; consentement analytique et données collectées à rapprocher des exigences.
- Aucune base de production consultée. Le statut réel des migrations appliquées, les paramètres Render/Neon, les SMS, paiements et déploiements restent non vérifiés.
- Aucun merge, déploiement, migration de production, changement Render/Neon ou activation commerciale effectués par cette étape.
- Inventaire de server/routes/index.js : 215 routes /staff/* (94 GET, 90 POST, 29 PUT, 2 DELETE) ; 69 OwnerGate/OwnerModule, 7 requireStaff, 1 requirePermission, 138 routes où la garde doit être vérifiée dans le service ; 46 blocs multilignes. Cartographie actualisée ajoutée dans docs/etape-0/CARTOGRAPHIE_ROUTES_STAFF_ACTUALISEE_2026-12-02.md ; matrice des 138 routes déléguées ajoutée dans docs/etape-0/MATRICE_ROUTES_STAFF_DELEGUEES_2026-12-02.md ; matrice des 77 gardes explicites ajoutée dans docs/etape-0/MATRICE_ROUTES_STAFF_GARDES_EXPLICITES_2026-12-02.md. Contrôles de services sensibles identifiés ; revue des 138 délégations encore en cours. Le stockage fichiers utilise PostgreSQL, vérifie les signatures binaires et protège les justificatifs par services staff audités ; recette dynamique non réalisée. Conservation distincte : preuves 90 jours, demandes annonceur 1 an renouvelable, badge Étoile 0 = suppression manuelle ; durées à valider juridiquement. Paiements : webhooks vérifiés par API fournisseur, dédoublonnés et transactionnels ; tests d'intégration avec fake, aucun test dédié checkout CinetPay/PayDunya identifié et aucun essai réel réalisé. Écart de droit repéré : `GET /staff/accounts` bloque le répertoire complet aux MODERATOR (confidentialité à confirmer) ; `POST /staff/accounts/:id/status` bloque le rôle malgré `moderation.restrict` et la matrice métier.
- Travail en cours : TASK-020 / Phase 0 approfondie sur la branche `audit/phase-0-owner-delegations-2026-12-02`, PR #130 en brouillon. PR #125 a été fusionnée dans main par le compte GitHub bkontao-crypto à 07:15 UTC (commit `ebe08fc0`) et PR #128 à 07:43 UTC (commit `4cac6449`) ; ces fusions portaient uniquement sur des documents, non effectuées par l'assistant. CI PR #130 : runs 46836783170 et 46837254397 réussis ; run 46837821737 en cours sur un head précédent ; run 46837985074 réussi sur le head 49f53a5d ; run 46838442387 en cours sur le head 307028da (npm ci et contrôle SW réussis, npm test en cours). Les matrices 138 routes déléguées et 77 gardes explicites sont dans docs/etape-0/.
- Étape suivante : terminer la matrice des routes, la revue des tests de non-autorisation, l'analyse de la logique Superadmin et des scripts de continuité. Présenter ensuite le diagnostic complet ; la Phase 1 et tout changement structurel restent soumis à validation explicite.

## 02/12/2026 — Connexion/Inscription : maquette + logo et nom du site personnalisables
- Branche `feat/task-019-maquette-identique` (main fusionnée, non modifiée ; aucun déploiement ni migration). Écrans connexion, inscription, OTP et récupération habillés selon la maquette `ika_so_connexion_inscription.html`, clair/sombre.
- Logo = réglage Superadmin « En-tête » (`GET /site-header`, cache `ika_header`, repli `/media/logo-ika-so.webp` si image absente/cassée) ; nom = `brand()` (réglage nom de la plateforme). Nouveau `public/js/components/auth-brand.js` ; bloc logo + nom en tête des cartes inscription et OTP ; `password-reset.js` utilise le même logo (corrige un `brandUpper` non importé). SW restampé.
- Vérifié : 37 tests ciblés OK ; Playwright 1274/390 px, clair/sombre, logo par défaut, logo personnalisé, image cassée. Suite complète non lancée (PostgreSQL absent du bac à sable) : CI à confirmer.
- Reste : redéploiement Render manuel + vérification du propriétaire avant toute fusion.

## 03/12/2026 — Récupération de mot de passe : icônes uniformes
- `password-reset.js` (branche `feat/task-019-maquette-identique`) : caractères texte `◐ ⌑ ✉ ✓ ←` remplacés par les icônes SVG du site (soleil/lune comme la page de connexion, cadenas, courrier, bouclier, coche, flèche). Vérifié 390 px clair/sombre et 1274 px, sans erreur JS.

## 03/12/2026 — Fix boutons Appeler / WhatsApp (fiche annonce)
- Cause : `POST /listings/:id/contact` appelait `listings.get()` (méthode inexistante) → TypeError → 500 « Une erreur est survenue » ; le numéro n'était jamais renvoyé.
- Correctif sur la branche `fix/contact-annonce-boutons` (depuis main) : `listings.ownerOf()` ajouté, route corrigée ; test `test/listing-contact-route.test.js` (2 OK). Non fusionné, non déployé. Suite complète : CI.

## 03/12/2026 — Fix méthodes de services manquantes (branche `fix/routes-methodes-manquantes`)
- `whatsapp.listTemplates()` ajoutée (API Meta `{WABA}/message_templates`) ; nouvelle variable d'environnement facultative `WHATSAPP_BUSINESS_ACCOUNT_ID` (sans elle : 503 explicite, rien ne plante).
- `notifier.notify()` inexistante : rappels/nouveaux leads CRM et paiement confirmé passent par `engagement.notify` (notification interne) + e-mail si la personne l'a activé (types CRM_LEAD, PAYMENT) ; jamais de SMS ni WhatsApp (décision du propriétaire : gratuit seulement). Le bloc paiement ne s'exécutait jamais (mauvais format de résultat) ; il s'appuie maintenant sur `paidPayment`.
- Inclut le correctif `listings.get` (commit cherry-pické). Test permanent `routes-methodes-services.test.js` (méthodes de services existantes). 77 tests ciblés OK ; suite complète : CI. Non fusionné, non déployé.


 audit/phase-0-staff-routes-2026-12-03
## Synchronisation GitHub — 03/12/2026
- PR #134 fusionnée dans `main` : commit `c9fbe42fb85378f72c1b478e2a210b2087142fca`, 12:22:03 UTC. CI post-fusion push #2842 : `success`.
- PR #137 fusionnée : commit `ac44786c61ed71fee3a85ab8eaae0b39254aec99`, 03:16:57 UTC.
- La migration 117, la configuration Render/Neon, la présence opérationnelle de `MFA_ENCRYPTION_KEY`, la recette navigateur/Android, la matrice exhaustive des 215 routes, le contrôle des Superadmin historiques, la validation APDP/juridique et le cycle de restauration réel sur instance jetable restent à contrôler séparément. Aucune de ces opérations n'est déclarée réalisée.
- Les paragraphes historiques indiquant PR #134 « en brouillon » décrivent l'état antérieur à sa fusion et ne constituent plus le statut courant.


## Audit staff — état au 03/12/2026
- PR #134 corrections P0 fusionnée dans `main` (commit `c9fbe42fb85378f72c1b478e2a210b2087142fca`), CI post-fusion #2842 réussie.
- PR #137 fusionnée (commit `ac44786c61ed71fee3a85ab8eaae0b39254aec99`).
- Travail actif sur `audit/phase-0-staff-routes-2026-12-03`, PR #140 brouillon : renforcement du test d'inventaire et de garde des 215 routes ; séparation des droits de lecture du répertoire de comptes et de sanction ; tests et matrices documentaires actualisés.
- `GET /staff/accounts` : ADMIN avec délégation `users` ou SUPERADMIN seulement ; `POST /staff/accounts/:id/status` : module `moderation`, permission `moderation.restrict`, hiérarchie des rangs vérifiée dans le service.
- CI du dernier HEAD en cours ; ne pas déclarer validé avant succès. Recette navigateur/Android, état réel de MFA, migration 117 et restauration réelle non vérifiés. Aucun changement Render/Neon/production.


## 03/12/2026 — Inventaire runtime corrigé
- Le routeur enregistre 216 endpoints `/staff/*` : 95 GET, 90 POST, 29 PUT et 2 DELETE. Il y a 215 déclarations statiques ; la boucle d'export des connexions crée deux endpoints (CSV et PDF) depuis une seule déclaration GET.
- Le test différencie désormais 216 endpoints dynamiques et 215 blocs statiques. Le contrôle de rôle des 216 endpoints reste ouvert au-delà des tests ciblés.
- Travail actif : PR #140 en brouillon, branche `audit/phase-0-staff-routes-2026-12-03`. CI #2857 a échoué uniquement sur l'attente erronée de 215 endpoints dynamiques (216 observés) ; le test a été corrigé pour utiliser 216/215. Une nouvelle CI doit confirmer le HEAD corrigé.


## 03/12/2026 — Renforcement des API statistiques
- Les 4 API GET `/staff/stats/overview`, `/rankings`, `/advertisers/:id` et `/compare` exigeaient `analytics.read` (permission présente dans ADMIN) sans vérifier le module `report`. Elles exigent maintenant `requireOwnerModule(report)` côté route, conforme au mapping UI `stats → report`.
- `POST /staff/stats/weights` reste `owner.stats` SUPERADMIN-only. Tests HTTP ajoutés pour ADMIN sans délégation, ADMIN délégué et SUPERADMIN.
- Répartition actuelle des déclarations : 81 gardes explicites + 134 gardes dans les services = 215 blocs ; 216 endpoints runtime avec l'export CSV/PDF.


## 03/12/2026 — module Alertes programmées
- Module `alerts` créé distinct de `moderation`, ajouté au catalogue et au mapping UI. `/staff/alerts`, suspension et lecture des plans exigent la délégation `alerts`; l'édition des plans reste SUPERADMIN-only.
- Classification actuelle : 112 gardes explicites + 103 contrôles service sur 215 déclarations statiques / 216 endpoints runtime.


## 03/12/2026 — Option A et Owner Center
- `accessFor` exige désormais ADMIN : MODERATOR ne peut plus charger le shell Owner Center ; ses routes de modération restent autorisées uniquement par `gate(moderation)`.
- Les permissions administratives sensibles sont retirées des droits hérités ADMIN et deviennent des octrois explicites ; migration 118 et rollback préparés, non exécutés en réel.
- Modules hors Owner Center : `alerts` séparé de `moderation` et `rules` (lecture) délégables à ADMIN ; édition des plans d'alertes et des règles réservée au SUPERADMIN.


## 03/12/2026 — état courant de la branche Phase 0
- Option A appliquée au code : permissions ADMIN sensibles désormais explicites, migration 118 préparée + rollback, non exécutée.
- MODERATOR refusé sur le shell Owner Center ; routes de modération conservées via `moderation` hors shell.
- Modules `alerts` et `rules` distincts ; journal d'audit exige `audit.read`; lecture des conditions officielles exige `rules`.
- Preuves : accès Moderator via moderation, accès Admin via trust ; pièces AGENCE filtrées sans `trust.agency_badge`.
- Inventaire : 112 gardes explicites + 103 contrôles service (215 statiques, 216 runtime). PR #140 draft ; HEAD `294d8bafb2a1e3d418f20dc005cb3eef3f3caf70`; CI #2992 en cours et #2993 queued.

- EXEC-001 : exécution autonome autorisée sur branche dédiée ; merge, déploiement, migration réelle, accès Render/Neon/production et secrets restent interdits sans autorisation distincte.

- P0-16 : les lectures Owner Center déléguées sont maintenant accessibles selon module + permission explicite ; écriture pipeline/campagnes et actions réclamations/visites/incidents cloisonnées. Le flux d'activité du dashboard est masqué sans audit.read. 112 gardes explicites + 103 contrôles service.

## 03/12/2026 — TASK-019 : séparation du type de compte et du rôle métier
- Branche active : `feature/task-019-type-compte`, PR #138 ouverte vers `main`, non fusionnée.
- Décision propriétaire : Particulier/Professionnel, puis rôle métier parmi Acheteur, Locataire, Propriétaire, Agence immobilière, Agent immobilier et Démarcheur mandaté.
- Champs dédiés : `ika_profiles.account_kind` et `ika_profiles.marketplace_role`. Le champ historique `account_type` (CLIENT/OWNER/AGENCY) reste réservé à la catégorie commerciale validée. Aucune déclaration ne donne un droit de publication ni un rôle staff.
- Migration 119 additive et rollback préparés ; aucune exécution réelle. Fiche détaillée : `AI_CONTROL/03_TASKS/TASK-019_INTERFACE_CONNEXION.md` ; autorisation : `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- CI intermédiaire a identifié une empreinte SW périmée ; valeur recalculée par CI : `ika-so-23e1d85871`, appliquée au commit `edb5254355db959df606f9fc5d877dc705a97dc2`. CI final sur ce HEAD à lire.
- Recette navigateur/Android et SMS réel non exécutés. Aucun merge, déploiement, migration réelle, opération Neon/Render ni activation commerciale.


### Validation automatisée TASK-019 — 03/12/2026
- CI run `47081659234`, job `144166897189`, HEAD `9790cec379bb6934726ef8cf621237e715a8fe14` : succès.
- `npm ci` réussi ; `stamp-sw:check` réussi (`ika-so-23e1d85871`) ; `npm test` : 863 réussis, 0 échec, 0 ignoré.
- La branche PR #138 contient ensuite des mises à jour documentaires uniquement. Aucun code applicatif modifié après le HEAD testé.
- PR #138 reste non fusionnée ; aucune migration réelle, aucun déploiement, aucun changement Neon/Render ; recette navigateur/Android et SMS réel restent à faire.

- Dépendance de séquencement : PR #134 porte migration 117 ; PR #138 porte 118 et 119. Préserver l'ordre 117 → 118 → 119 et rebaser #138 sur `main` après intégration de #134 ; aucune fusion/migration réelle n'a été faite.
main
