# État de reprise — référence courante

## Mise à jour — 27/12/2026 — APK : connexion Google (en attente du propriétaire)
- PR #373 fusionnée. Branche `fix/apk-google-2026-12-27` depuis `main` `0cbc91e`. Préparé, APK non reconstruit.
- Cause : `GOOGLE_WEB_CLIENT_ID` vide à la construction ; signature différente à chaque construction.
- Workflow : clé fixe lue dans le secret `ANDROID_KEYSTORE_B64` ; version 1.0.6 (code 7).
- Attendu du propriétaire : client OAuth Android (`com.ikaso.app.debug`, SHA-1 `FB:74:79:62:62:EC:DF:CB:FD:BB:DD:A0:3D:72:44:3F:96:3E:8F:B6`), ajout du secret, ID client Web.
- 27/12 15:30 : ID client Web ajouté (526712e). Construction en échec : secret `ANDROID_KEYSTORE_B64` absent. Après ajout : relancer le workflow `apk` sur la branche, vérifier la signature de l’APK.

## Mise à jour — 27/12/2026 — APK : nouvelle adresse du site
- Demande du propriétaire. Branche `fix/apk-nouvelle-adresse-2026-12-27` depuis `main` `54b7cb3`.
- L'application ouvrait `ika-so.onrender.com` ; adresse actuelle : `ika-so-e1s2.onrender.com` (build.gradle.kts, manifeste, README Android).
- Workflow `.github/workflows/apk.yml` : construit l'APK (debug, comme le précédent) et le dépose dans `public/downloads/ika-so.apk` sur la branche.
- La clé de signature change à chaque construction : désinstaller l'ancienne application avant d'installer. Clé de publication stable à créer (voir SIGNATURE.md).
- À faire : vérifier l'APK construit, essai sur téléphone, fusion par le propriétaire.

## Mise à jour — 26/12/2026 — visites centralisées, reçu, écran Contacts centralisés, style du compte
- Branche `fix/visites-recu-contacts-compte-2026-12-26` depuis `main` `ef4a1b63`. Choix du propriétaire du 26/12. Aucune migration. Non fusionnée.
- **À pousser** : fichiers livrés en archive à un autre agent. Remplacer le script par ces fichiers : supprimer `.github/apply.py` de la branche, fermer la PR #368 sans la fusionner (ou retirer le workflow temporaire s'il a été fusionné), puis contrôler la CI de la PR #367.
- Fait : propriétaire écarté des visites centralisées (listes, actions, export, compteurs) ; reçu de paiement de nouveau envoyé par le webhook ; écran « Contacts centralisés » (sans bandeau d'analyse, hors écrans délégables) ; style des accès et états du compte.
- Tests locaux PostgreSQL 16 : 1331/1334 ; 3 échecs d'environnement (2 hooks Git, `restore-check`). Recette navigateur et envoi réel du reçu : non faits.
- À supprimer par le propriétaire (pas d'outil côté agent) : `fix/owner-center-responsive-mobile`, `fix/entete-clignotement-2026-12-17`, `docs/task-021-fiches-instruction`.
- Prochaine action : vérifier la CI, recette visuelle, puis décision de fusion.

Branche de cette mise à jour : `fix/partage-annonce-apercu-2026-12-25`.

## Mise à jour — 25/12/2026 — Aperçu WhatsApp des annonces partagées
- Demande du propriétaire du 25/12/2026 : corriger l'aperçu WhatsApp des annonces partagées. Branche `fix/partage-annonce-apercu-2026-12-25`, depuis `main` `720d1b59` (PR #364 fusionnée et déployée, migration 144 appliquée).
- Cause : le partage envoyait `/#/annonce/…`, que le serveur ne reçoit pas. Il envoie maintenant `/a/:id` (page avec photo, titre, prix). Sans `PUBLIC_URL`, l'adresse de l'image suit le https annoncé par l'hébergeur. Aucune migration.
- Essai navigateur local : lien partagé, balises `og:` présentes, bouton « Contacter » ramène à la fiche. Aperçu réel dans WhatsApp : à vérifier par le propriétaire après fusion. Les publications « Découvrir » gardent une adresse `#/` (pas de page dédiée).

## Mise à jour — 25/12/2026 — Owner Center : suivi des prospects et actions du jour
- Demande du propriétaire du 25/12/2026 : « Mettre en place tout » (7 propositions). Branche `feat/owner-actions-clients-2026-12-25`, depuis `main` `d4377480` (PR #363 fusionnée).
- Niveau C : **migration 144** (additive, retour arrière `scripts/rollback/144_…`) : `ika_crm_pipeline.follow_up_at`, `user_id` ; table `ika_staff_preferences` (RLS). Fusion par le propriétaire. **Render déploie automatiquement `main` et le serveur applique alors la migration sur la base réelle** : sauvegarde à vérifier avant de fusionner.
- Fait : export CSV inscrit au journal ; bouton « Suivre » (prospect → CRM, sans copier le téléphone) et date de relance ; « À faire aujourd'hui » sur la vue générale ; résumé hebdomadaire (désactivé par défaut) ; tri des tableaux sur téléphone ; préférences liées au compte.
- Vérification en ligne (lecture seule) : déploiement Render de `d4377480` « live » ; base Supabase `Ika_So` à la migration 143 ; `IKA_SO_TEST` sans table `_migrations`. Journal Render : `TRUST_PROXY` absent (compteurs anti-abus communs à tous les visiteurs) et `BACKUP_DIR` absent (sauvegardes sur disque éphémère). Non modifiés.
- Essai de charge local (50 000 comptes, 20 000 annonces, 1 million d'événements) : écrans sous 0,7 s, sauf observatoire 1,3 s et « Clients & prospects » 1,0 à 2,7 s. Pas de correction jugée nécessaire.
- Tests locaux : 1328/1329 (échec `restore-check` déjà connu) ; Chromium 1366 et 390 px sans erreur.
- Non vérifié : envoi réel d'e-mail (non configuré) ; recette du propriétaire. Offre gratuite Render : si le serveur dort, le résumé part à son réveil.
- Prochain numéro de migration libre : 145.

## Mise à jour — 25/12/2026 — Owner Center : contrôles communs par groupe
- Demande du propriétaire (« un groupe d'écrans à la fois jusqu'à la fin, puis je fusionnerai »). Branche `ui/owner-center-controles-2026-12-25`, depuis `main` `fb661e76` (la PR #359 est déjà fusionnée). PR vers `main`, non fusionnée.
- Sur les 8 groupes : barre d'onglets du groupe, « Vue du groupe », favoris, actualisation. Tableaux : filtre, tri, pagination, colonnes masquables ; export CSV pour le Superadmin seulement. Préférences (densité, analyse affichée, période, lignes par page), conservées dans le navigateur.
- Corrigés à la relecture : courbes hors des cartes, fil d'Ariane sur deux lignes, maison du bandeau déplacée, indicateurs des expirations empilés, grille des comptes.
- Aucune migration, aucune route ni droit modifiés.
- Tests locaux : 1325/1326 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, 61 pages : aucune erreur, aucun débordement de page. Données de démonstration seulement.
- Limites : sur téléphone les tableaux sont en cartes, sans tri par en-tête ; l'export CSV n'est pas journalisé ; performance sur gros volume non mesurée ; recette du propriétaire et déploiement non faits.

## Mise à jour — 24/12/2026 — Owner Center : bandeaux d'analyse et « Clients & prospects »

- PR #359 fusionnée dans `main` le 24/12/2026 ; commit de fusion `b6d6b6994e7ced3139c7e11562b32603ed3101bc`.
- CI post-fusion #6396 : succès ; jobs `test`, `docker`, `service-worker` réussis ; 1 324 tests réussis, 0 échec, 0 ignoré.
- Périmètre : bandeaux analytiques Owner Center et écran Superadmin « Clients & prospects » en lecture seule ; routes `GET /staff/owner/insights/:screen` et `GET /staff/owner/audience`.
- Sécurité documentée : audience nominative réservée au Superadmin ; aucun e-mail ni téléphone renvoyé par cette vue ; réponses `no-store`.
- Aucun changement de migration dans la PR #359. Dernière migration repérée : 139 ; application sur Neon non vérifiée.
- Recette préparée dans `AI_CONTROL/03_TASKS/RECETTE_OWNER_CENTER_CLIENTS_PROSPECTS.md`. Elle reste non exécutée sur un environnement déployé.
- Déploiement Render, données réelles, performance sur gros volumes et validation du propriétaire : non vérifiés.
- La recette doit distinguer PASS, FAIL et BLOCKED ; un cas non exécuté ne vaut pas validation.

## Mise à jour — 23/12/2026 — pièces jointes de la messagerie
- Branche `feat/pieces-jointes-messagerie` (depuis `main` `8bfcbcc3`). Migration 143 : une pièce jointe par message (JPEG, PNG, WebP, PDF ; 2 Mo ; 10 par heure), lisible par les deux participants seulement. Pas encore pour les échanges avec l'équipe de la plateforme.
- Tests locaux : voir la PR. Écran non essayé dans un navigateur. Non fait : PR, CI, fusion, déploiement.
## Mise à jour — 23/12/2026 — Centre des activations : interface et lien GitHub
- Demande du propriétaire. Branche `ui/centre-activations-coherent-2026-12-23`, PR #358, fusionnée le 23/12/2026.
- Écran refait : compteurs-filtres (leur somme = total), recherche, cartes par famille, onglets, « Tout vérifier ». Lien GitHub retiré (seul lien vers le dépôt trouvé dans `public/` et `server/`) ; test ajouté. Corrigés : texte « null » dans la fiche et l'assistant, lien « Pixels marketing » vers le mauvais onglet. Aucune migration ; règles d'activation inchangées.
- Services externes fonctionnels (Mapbox, paiements, Google, pixels sous consentement, e-mail/SMS) conservés.
- Tests locaux (PostgreSQL 16 jetable) : 1320/1321 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, clair et sombre : aucune erreur, aucune requête externe.
- Reste : recette visuelle du propriétaire ; déploiement non vérifié.

## État réel du dépôt — 22/12/2026

- Branche de référence : `main`, HEAD observé `677a9f0917b356e0c54d26c1636e247629cca083`.
- PR #266 : GitHub la signale fermée et fusionnée vers `main` ; 121 fichiers intégrés, dont migrations 135, 137, 138 et 139.
- PR #353 : fermée et fusionnée selon GitHub ; 11 fichiers Markdown, CI #6345 et #6346 réussies.
- PR #354 : publicité dans la fiche d'annonce, fusionnée ; CI #6351 réussie sur `test`, `docker` et `service-worker`.
- PR #350 : fermée sans fusion.
- Migration 139 : dernière numérotation observée dans le dépôt ; exécution sur Neon non vérifiée.
- Aucune recette authentifiée complète, validation visuelle du propriétaire, paiement réel, certification de production ou déploiement Render n'est attesté ici.
- Avant toute nouvelle migration : vérifier la dernière migration, l'ordre, les conflits et l'état réellement appliqué sur Neon si accessible.

Démarrage : `AI_CONTROL/00_START_HERE.md`. Tâche interrompue : `AI_CONTROL/04_HANDOVER/LIVE.md`. Verrou : `AI_CONTROL/03_TASKS/CURRENT_TASK.md`.

# ÉTAT DE REPRISE AGENT
# ÉTAT DE REPRISE AGENT — IKA SÔ

Démarrage : `AI_CONTROL/00_START_HERE.md`. Tâche interrompue : `AI_CONTROL/04_HANDOVER/LIVE.md`. Verrou : `AI_CONTROL/03_TASKS/CURRENT_TASK.md`.
Cette fiche ne garde que l'état durable. Le détail historique est dans Git : la version complète d'avant l'allègement est celle du commit `99b6fc3` (ne pas le recopier ici).

**Objectif :** [Cahier d'ordonnance technique](https://github.com/bkontao-crypto/Ika-so/blob/main/CAHIER%20D'ORDONNANCE%20TECHNIQUE_Refonte%20complète%20du%20système%20économique%2C%20commercial%20et%20financier)

## Mise à jour — 22/12/2026 — publicités latérales sur toutes les pages, saut de mise en page
- Demande du propriétaire. Branche `fix/pub-laterale-pages-et-saut-2026-12-22`, PR #349 vers `Nouvelle/Conception_de_sponsoring` ; fusion demandée par le propriétaire le 22/12. Déploiement non vérifié.
- Découvrir, Annonceurs, Partenaires, Carte : publicités latérales (« accueil » et « annonces ») en plus des campagnes sponsorisées. Colonne réservée dès le premier affichage (le contenu ne rétrécit plus). Nouveau composant `public/js/components/sidebar-ads.js`. Aucun serveur, base ni migration.
- Tests locaux (PostgreSQL 16 jetable) : 1315/1316 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, publicités retardées : largeur du contenu constante sur les six pages. Recette du propriétaire à faire.

## Mise à jour — 22/12/2026 — bouton « Voir l'annonce » sans effet sur la fiche
- PR #346 (colonne de droite) fusionnée par le propriétaire. Branche `fix/bouton-pub-fiche-2026-12-22`, PR vers `Nouvelle/Conception_de_sponsoring`, non fusionnée.
- Cause : la fiche affichait une publicité renvoyant vers elle-même. Elle n'y est plus affichée.
- Tests locaux : 1316/1317 (échec `restore-check-postgres-roundtrip`, déjà présent) ; clic vérifié dans Chromium.

## Mise à jour — 22/12/2026 — publicités en colonne de droite
- Demande du propriétaire (référence : colonne « Sponsorisé » de Facebook). Branche `fix/pub-laterale-2026-12-22`, PR #346 fusionnée par le propriétaire le 22/12.
- Accueil, Acheter/Louer/Terrains, Carte, Découvrir, Annonceurs, Partenaires : publicités en petites cartes dans une colonne à droite (≥ 1100 px), au-dessus du contenu en dessous. À l'accueil la colonne commence sous la bannière. Aucun changement serveur ni base.
- Tests locaux (PostgreSQL 16, base jetable) : 1315/1316 ; l'échec `restore-check-postgres-roundtrip` se produit aussi sans ce changement. Captures vérifiées à 1366 et 390 px.
- À savoir (TASK-050, PR #344) : une campagne sponsorisée est montrée au plus 3 fois par visiteur et par 24 h.

## Mise à jour — 22/12/2026 — limite des deux Superadmin
- Branche `securite/limite-deux-superadmin` (depuis `13cc81f2`). Migration additive 138 : la base refuse un Superadmin sans emplacement ; retour arrière dans `scripts/rollback/`.
- Tests : 1314/1316 (les 2 échecs viennent du bac à sable, hooks Git ignorés). Des jeux d'essai ont été adaptés à la règle.
- Non fait : push, PR, CI, fusion, déploiement.

## Mise à jour — 21/12/2026 — intégration de `main` dans la branche de sponsoring
- Branche locale `integration/main-vers-sponsoring-2026-12-21` : `main` (`cc876c40`) fusionné dans `Nouvelle/Conception_de_sponsoring` (`ecdee95a`). Accord du propriétaire : préparer et tester, sans fusion. Niveau C (la migration 136 arrive avec `main`).
- Conflits résolus : `listing.js` (les deux changements), `server/services/index.js` (union des services), `test/i18n.test.js` (version sponsoring), `SUIVI_EXECUTION.md` (les deux), `sw.js` (empreinte recalculée).
- Tests locaux (PostgreSQL 16) : 1313/1315. Les 2 échecs (`pre-commit-hook.test.js`) viennent du bac à sable, qui ignore les hooks Git.
- Non fait : push, PR, CI GitHub, recette navigateur, déploiement.

## Mise à jour — 14/12/2026 — corrections de l'audit du 13/12
- Branche `Correction-audit-13-12-2026` (base `f84de2a`), poussée, non fusionnée, non déployée ; migration additive 136 (non appliquée sur base réelle). Détail et restes : `AI_CONTROL/03_TASKS/AUDIT_2026-12-13_CORRECTIONS.md`.
- `npm test` 1187/1187 (PostgreSQL 16 jetable, base neuve). A-12 : purge automatique ajoutée, coupée par défaut. PR vers `main` ouverte, non fusionnée.
- Prochaine action : revue et décision de fusion par le propriétaire ; résoudre les conflits avec la PR #266.

## Mise à jour — 05/12/2026 — PR n°151 : résolution de conflits
- À la demande du propriétaire, `main` (`8be5de8`) intégré dans `audit/task-025-services-batch-5-2026-12-04`. Conflits résolus dans `CURRENT_TASK.md` et `Important/SUIVI.md` : les deux versions sont conservées. Les statuts datés du 04/12 sont de l'historique (la PR n°150 a depuis été fusionnée, le 05/12).
- Documentation seulement ; PR n°151 non fusionnée. La branche `audit/task-025-services-batch-5-reprise-2026-12-05` vise à remplacer cette PR : n'en garder qu'une.

## Mise à jour courante — 03/12/2026 — TASK-019, PR n°138 (type réel du compte) : correctifs de revue
- Cette fiche n'avait pas été actualisée depuis le 01/12 (sections ci-dessous). État du 02-03/12 d'après `AI_CONTROL/04_HANDOVER/LIVE.md` (lu, non revérifié) : PR n°118 (TASK-019) fusionnée le 02/12 à 04:30:53 UTC (commit `89e2ef33`) ; PR n°121 à n°124, n°125 et n°128 fusionnées (les deux dernières : documentation seulement) ; audit Phase 0 en cours (PR n°130, brouillon, documentation).
- PR n°138 ouverte (non brouillon) : branche `feature/task-019-type-compte` vers `main`. Migration additive 118 (`migrations/118_type_compte.sql` : colonne `ika_profiles.account_type`, CLIENT par défaut, OWNER ou AGENCY seulement après approbation d'une demande « Devenir annonceur » ; reprise depuis la demande approuvée la plus récente) et retour arrière `scripts/rollback/118_type_compte_down.sql`. La catégorie AGENCY de `resolveCategories` vient désormais de `account_type` et non du libellé `display_role` ; `monetization.categoriesOf` lit la colonne.
- Avant correctifs (tête `b0c5cf7`) : contrôle `test` en échec (exécutions 47024660672 et 47024879024, journaux non lus) ; revue Codex : 2 constats P1 non résolus (`account_type` jamais posé à l'approbation ; test `task-019-otp-required` incompatible avec `login.js`).
- Correctifs poussés en UN commit `dfa1bcf` sur la branche : (1) `advertiser-applications.decide()` pose `account_type` à l'approbation (AGENCE vers AGENCY, sinon OWNER), dans la même transaction que la décision ; (2) `public/js/pages/login.js` n'envoie plus de libellé de rôle avec la demande OTP (le type choisi n'oriente que la redirection) ; (3) tests alignés sur le nouveau contrat : `monetisation-policy` (le libellé seul ne donne plus AGENCY), `agency-subscriptions-service-pg` (compte agence créé avec `account_type = 'AGENCY'`) ; ajout du test d'approbation `test/task-019-approbation-type-compte.test.js` (4 tests, fausse base). Écart : l'expression régulière des accents de `applyUsernameSuggestion` est écrite avec des échappements `\u0300-\u036f` (même comportement).
- Tests : AUCUN exécuté par l'agent (pas d'exécution possible ici). Après le commit `dfa1bcf`, 2 contrôles `test` en échec en environ 30 secondes, journaux non lus : cause non confirmée, probablement `stamp-sw:check` (le fichier `public/js/pages/login.js` a changé sans `npm run stamp-sw`), ce qui empêcherait `npm test` de tourner. Ne pas présenter la PR comme vérifiée.
- À faire par le propriétaire : `npm run stamp-sw` puis `npm run stamp-sw:check`, pousser, relever la CI complète (`npm test`, dont les tests PostgreSQL). Fusion non autorisée par cette tâche ; migration 118 non exécutée (sauvegarde ou branche Neon avant tout déploiement). Dernière migration connue : 118 (PR n°138, non fusionnée) ; « prochaine migration libre : 113 » plus bas est périmé.
- Points ouverts, non traités (hors des 3 correctifs) : l'auto-approbation de `assertCanPublishListing` (demande non exigée) écrit `display_role` mais pas `account_type` ; `accounts.requestOtp` accepte encore un libellé de rôle envoyé directement à l'API et l'écrit avant la validation du code (le navigateur ne l'envoie plus) ; les comptes dont seul le libellé « Agence immobilière » était posé, sans demande approuvée, ne sont plus AGENCY (voir le commentaire de la migration 118) ; `AI_CONTROL/03_TASKS/CURRENT_TASK.md` et `LIVE.md` ne mentionnent pas encore cette PR.

## Mise à jour précédente — 01/12/2026 — TASK-015 étape 3
- PR n°95 (règles métier) et PR n°96 (migration 112, service et API) sont fusionnées dans `main`. PR n°97 (fiabilisation du nettoyage du test PostgreSQL) est également fusionnée, commit `6478d85c`, workflow GitHub n°1262 réussi.
- Le correctif PR n°97 rapporte 20 exécutions isolées sans échec et `npm test` 819/819 en bac à sable PostgreSQL 16. Ces preuves concernent la base avant l'étape 3 ; elles ne valident pas les nouveaux écrans.
- Étape 3 autorisée par le propriétaire le 01/12/2026 (niveau A, sans migration). Branche active : `feature/task-015-interfaces`, PR n°98 ouverte en brouillon vers `main`. Interfaces participant et Owner Center en développement ; tests de contrat, correspondance API et syntaxe ajoutés. Les premiers contrôles ont fait corriger la syntaxe Owner Center, les conventions de marque, le sitemap et l'analytics ; l'empreinte Service Worker officielle `ika-so-6c33a4da75` est appliquée. Nouvelle CI complète et recette navigateur en attente.
- Limites à traiter ultérieurement avec cadrage : création nécessitant l'identifiant de la contrepartie ; absence de contrainte anti-doublon explicite dans la migration 112/service ; absence de rattachement multi-agent des agences.
- L'espace participant ne donne accès qu'au propriétaire de l'annonce ou à la contrepartie. L'accès global d'une agence aux dossiers de ses agents n'est pas disponible dans le modèle actuel ; aucun droit transversal n'est ajouté sans rattachement d'équipe et permission serveur.
- Migration 112 présente dans le dépôt mais non exécutée ; aucune opération Neon/Render/production. Commissions PENDING, taux/montant NULL, non exigibles et non payables ; aucun paiement ni retrait.

## Dernière actualisation — 01/12/2026, après fusion de TASK-014 étape 4
- TASK-014 étapes 1 à 4 sont fusionnées dans `main`. PR n°92 fusionnée le 2026-12-01 à 05:43 UTC, commit `496fa62a5bbc87afcc34cba0605f3f83a59833ee`.
- CI finale avant fusion : workflow GitHub n°1191 sur le HEAD `bfb20c38062e58f244fcde0acce1e9cadaac7556`, `npm ci`, `npm run stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré.
- PayDunya PUSH intégré pour Orange Money Mali uniquement ; Wave/Moov restent manuels. Aucun appel API réel, paiement, test navigateur, déploiement ou changement de production ; interrupteurs `payouts`, `payout_manual` et `payout_provider` coupés par défaut.
- Avant ouverture réelle des retraits : recette navigateur, confirmation des conditions réglementaires au Mali, exécution de la reprise des commissions, validation et essais supervisés PayDunya. Voir `docs/RETRAITS.md` et la fiche TASK-014.

## 1. Historique durable au 01/12/2026
- Fusionnées le 29/11 : PR n°39 (contacts centralisés), n°41 (serveur des apporteurs, migration 105), n°42 (test abonné Premium), n°43 (écarts des annonces expirées, lot 2), n°44 (écrans des apporteurs), n°45 (activation d'AI_CONTROL), n°49 (journal financier en ajout seul, migration 106, Phase 5 lot 1), n°53 (service et routes de lecture du journal, Phase 5 lot 2), n°54 (écran « Journal financier » du Owner Center, fusionnée à 20h58 UTC, commit `21baddc`). PR n°36 et n°37 fermées sans fusion (socle apporteurs de la PR n°38 conservé, migration 104). L'état de la PR n°40 n'a pas été revérifié.
- Fusionnées avec accord du propriétaire : PR n°59 (TASK-011 étape 1, règles pures `server/lib/split-rules.js`, sans migration) et PR n°60 le 30/11 (correctifs de l'étape 1 : clés de condition inconnues refusées, tri binaire, motif « plafond nul » ; commit de fusion `024a7ca`). Contrôle `test` de la PR n°60 : 2 contrôles réussis sur `b2a6212`, conclusion relue par l'agent, détail non lu ; `npm test` non relancé en local après les correctifs ; contrôle sur `main` après fusion non lu.
- Phase 5 lot 3 (TASK-011, moteur de répartition §21) étapes 2 à 4, fusionnées le 30/11 : PR n°62 (migration 107, tables `ika_split_rules` et `ika_split_allocations`, retour arrière `scripts/rollback/107_repartition_revenus_down.sql`, `test/split-rules-pg.test.js`, commit de fusion `e4fba2d`), PR n°64 (service `server/services/revenue-split.js` branché sur les commandes, parts au journal avec l'origine « SPLIT » hors des totaux, interrupteur `revenue_split` coupé par défaut) et PR n°65 (routes `server/routes/economy-split.js`, écran Owner Center « Règles de répartition » `public/js/owner/v-split.js`, ventilation dans l'écran du journal, commit `9bd5c0f`). Vérifié en local par Claude Code d'après le backlog et `SUIVI_EXECUTION.md` : `npm test` 743/743 (étape 2, commit `e4fba2d`), 745/745 (étape 3), 750/750 (étape 4) sur PostgreSQL 16 ; recette navigateur de l'étape 4 (création, simulation 10 000 → 4 000 / 6 000, activation, interrupteur ; clair, sombre, ordinateur, mobile ; 0 erreur console). Ces résultats ne sont pas revus par l'agent de la présente session. Limites : toutes les parts des bénéficiaires sont écrites en `PARTNER_COMMISSION` (la règle n'a pas de type de bénéficiaire) ; seuls les paiements de commandes sont répartis (pas les anciens paiements Premium). Statut : RÉALISÉ, VÉRIFIÉ EN LOCAL. Production non vérifiée ; migration 107 non déployée.
- Phase 4 (apporteurs d'affaires) : serveur et écrans sont sur la branche principale. Vérifié en local avant la PR n°44 : `npm test` 716/716 sur PostgreSQL 16, `stamp-sw:check` à jour, recette navigateur réussie. Non vérifié après déploiement ; production non vérifiée.
- Phase 5 lot 1 : la migration 106 (`ika_financial_entries`, déclencheur sur `ika_payments`) est sur la branche principale. Son application en production n'est pas vérifiée : elle s'applique au démarrage du serveur, donc sauvegarde ou branche Neon avant déploiement.
- Phase 5 lot 2 (TASK-008) : lecture du journal en lecture seule (`GET /api/staff/economy/journal` et `/totals`, permission `economie.revenus`) et écran Owner Center « Journal financier » (Superadmin), sans migration. Contrôle `test` de la PR n°54 réussi (déclaré par le propriétaire, non relu par l'agent). Vérifié en local : `npm test` 730/730, recette navigateur complète (clair, sombre, mobile, état vide, pagination, filtres) ; débordement en largeur corrigé par TASK-010 (731/731). Non vérifié : production. Voir `docs/JOURNAL_FINANCIER.md`.
- Phase 5 lot 4 (TASK-012, portefeuilles) étape 1 : lecture des soldes, sans migration (`server/services/wallets.js`, `server/routes/economy-wallets.js`, `GET /api/me/wallet`, `GET /api/staff/economy/wallets` et `/:partnerId`, permission `economie.commissions`, `docs/PORTEFEUILLES.md`). PR n°68 fusionnée le 30/11 avec accord du propriétaire. Écrite depuis le chat, sans exécution locale par l'agent : 2 contrôles `test` réussis sur `dfa679d` (conclusion relue, détail non lu, on ignore si `test/wallet-lecture-pg.test.js` a tourné ou été ignoré) ; le propriétaire a déclaré les tests faits (« C'est déjà fait »), résultat chiffré non communiqué. Vérifié en exécution le 30/11 dans le bac à sable de l'agent (pas sur la machine locale du propriétaire) : `npm test` 751/751 sur PostgreSQL 16.15, sur `main` au commit `7bebd12`, 0 échec, 0 ignoré ; `test/wallet-lecture-pg.test.js` 1/1, non ignoré ; `stamp-sw:check` à jour. Statut : RÉALISÉ, VÉRIFIÉ EN BAC À SABLE. Production non vérifiée.
- Phase 5 lot 4 (TASK-012) étape 2 : commissions d'apporteurs écrites au journal à la validation (autorisée le 30/11, niveau C). PR n°71 FUSIONNÉE (19h18 UTC) : migration 108 (colonnes `referral_commission_id`, `referral_seq` sur `ika_financial_entries`, rang unique, contraintes de signe), retour arrière `scripts/rollback/108_commissions_apporteurs_journal_down.sql`, service `server/services/referral-journal.js` (appelé par `decideCommission` et `onOrderRefunded`, même transaction), interrupteur `referral_journal` coupé par défaut (`GET`/`PUT /api/staff/economy/referral/journal`), origine `REFERRAL` hors des totaux du journal, `test/referral-journal-pg.test.js`, `docs/COMMISSIONS_APPORTEURS_JOURNAL.md`. Vérifié en bac à sable le 30/11 avant fusion : `npm test` 752/752 (PostgreSQL 16), `stamp-sw:check` à jour, 108 appliquée → retour arrière → réappliquée → relancée sans effet. Production non vérifiée.
- Phase 5 lot 4 (TASK-012) étape 3 : écrans (niveau A, aucune migration) : `public/js/owner/v-wallets.js` et `wallet-format.js` (rubrique « Portefeuilles » de l'Owner Center, entrée de menu Superadmin, interrupteur `referral_journal`), bloc portefeuille de l'apporteur dans `public/js/pages/apporteur.js` à la place de « Paiements reçus : aucun », `test/portefeuilles-ecran.test.js`, reconnaissance de `GET /me/wallet` par le test `api-links`. PR n°72 fusionnée le 30/11 à 20h33 UTC (commit `1d75119`). Contrôle `test` : 2 contrôles réussis (conclusion relue, détail non lu). Recette navigateur (clair, sombre, mobile, état vide) : « tout est conforme », déclaré par le propriétaire le 30/11, sans résultat chiffré ni détail écrit, non vue par l'agent. Statut : RÉALISÉ, RECETTE DÉCLARÉE CONFORME. Production non vérifiée.
- Phase 5 lot 4 (TASK-012) étape 4 : code de la reprise des commissions déjà validées sans écriture au journal (niveau C pour l'opération de données ; le code ne touche aucune base ; aucune migration) : `server/lib/referral-backfill.js`, `scripts/reprise-commissions-journal.mjs` (simulation par défaut ; réutilise `referralJournal.sync` ; refuse d'écrire si l'interrupteur `referral_journal` est coupé ; l'écriture de reprise est datée du jour de la reprise), `test/referral-backfill-pg.test.js`, `docs/REPRISE_COMMISSIONS_JOURNAL.md`. PR n°74 fusionnée par le propriétaire le 30/11 à 22h09 UTC (commit de fusion `d79d121`), deux minutes après son ouverture ; écrite depuis le chat, sans exécution locale par l'agent. Contrôle `test` de GitHub : 2 contrôles réussis sur la PR n°74, terminés à 22h08 et 22h09 UTC, avant la fusion (conclusion relue par l'agent via l'API ; détail non lu : on ignore le nombre de tests et si `test/referral-backfill-pg.test.js` a tourné ou a été ignoré). Le propriétaire a confirmé : « le test a été fait sur GitHub et s'est bien passé ». Aucun `npm test` local ou en bac à sable pour cette étape. Le script n'a jamais été lancé à la connaissance de l'agent, ni en simulation ni en écriture : à confirmer. Statut : RÉALISÉ, FUSIONNÉ, CONTRÔLE `test` RÉUSSI (détail non lu). Production non vérifiée ; aucune écriture de reprise en production confirmée.
- Phase 5 lot 5 (TASK-014, retraits) étape 1 : demandes et contrôle du solde. PR n°79 FUSIONNÉE par le propriétaire le 01/12 à 00h57 UTC (commit de fusion `74cdb1d`, niveau C, migration 109). Aucun versement ni écriture au journal ; interrupteur `payouts` coupé par défaut ; seuils XOF de départ posés par la migration. Contrôle `test` de GitHub : 2 contrôles réussis sur `e9b171f` (conclusion relue par l'agent via l'API, détail non lu). Chiffre annoncé par la PR, non revérifié par l'agent de la présente session : `npm test` 771/771 sur PostgreSQL 16 dans le bac à sable de l'agent précédent (0 échec, 0 ignoré), `stamp-sw:check` à jour, migration 109 appliquée, retirée, réappliquée et relancée sans effet. Aucune relecture du diff par l'agent avant la fusion (le propriétaire a fusionné sans la demander). Détail : `docs/RETRAITS.md`. Statut : RÉALISÉ, FUSIONNÉ, CONTRÔLE `test` RÉUSSI. Production non vérifiée ; migration 109 non déployée.
- Phase 5 lot 5 (TASK-014) étape 2 : validation et exécution manuelle. Migration additive 110 et retour arrière `scripts/rollback/110_retraits_validation_execution_down.sql` ; extension des règles pures, service et routes de vérification, validation simple/seconde validation, rejet, exécution manuelle, échec et régularisation ; écritures `PAYOUT` et `PROVIDER_FEE` liées au journal ; interrupteur `payout_manual` absent/coupé par défaut et subordonné à `payouts`. PR n°83 fusionnée à 01h48 UTC (migration, service, règles et tests) ; PR n°85 fusionnée à 01h58 UTC (routes et correction de sécurité de `canTransition` pour les propriétés héritées, avec test). CI des deux PR réussie ; CI `main` réussie au commit `169530ab` à 03h48 UTC. Aucun paiement réel, aucune activation et aucun déploiement vérifiés. Détail : `docs/RETRAITS.md`. Statut : RÉALISÉ ET FUSIONNÉ ; validation en production non effectuée.
- Dernière migration présente sur la branche principale : 112 (`migrations/112_transactions.sql`, TASK-015, PR n°96). Migration 112 non exécutée ; prochaine migration libre présumée : 113, à revérifier dans `migrations/` et les PR ouvertes avant de la nommer. Migrations 106 à 112 en production : non vérifiées/non déclarées déployées ; sauvegarde ou branche Neon avant tout déploiement.
- Écart avec le cahier d'ordonnance (état des lieux du 30/11, d'après ce suivi, la liste des migrations 001 à 108 et le contenu de la racine et de `docs/` ; le code n'a pas été relu module par module) : phases 0 à 4 faites ; phase 5 : lots 1 à 4 faits (journal, lecture, répartition, portefeuilles), lot 5 (retraits §20.1) : étapes 1 et 2 fusionnées, étapes 3 et 4 non autorisées ; lot 6 (TASK-015, transactions immobilières, modules 4 et 5) : étapes 1 et 2 fusionnées, étape 3 en cours sur branche dédiée, étape 4 (recette) à faire ; phase 6 (contacts qualifiés, vérifications payantes, visites payantes, publicités intégrées, services professionnels, gestion immobilière) et phase 7 (recette finale) à faire. Modules 2 et 3 partiels : avantages des agences (§5.2), états d'abonnement (§5.3) et emplacements du sponsoring (§6.2) non gérés. Documents du §32 absents de la racine et de `docs/` : `DOCUMENTATION_PAIEMENTS.md`, `DOCUMENTATION_COMMISSIONS.md`, `GUIDE_OWNER_CENTER_ECONOMIQUE.md`, `PLAN_TESTS_ECONOMIQUES.md`, `ETAT_ACTUEL.md`. Fournisseurs de paiement réels (CinetPay, PayDunya) jamais testés : seuls des paiements d'essai sont consignés, donc le critère « fournisseurs réellement testés » du §34 n'est pas rempli. La suite proposée est dans `AI_CONTROL/03_TASKS/TASK_BACKLOG.md` (TASK-014 à TASK-018).
- TASK-015 étape 3 (interfaces propriétaire/agence et Owner Center) est autorisée et en cours sur `feature/task-015-interfaces`. Aucune étape au-delà de ce périmètre n'est autorisée ; l'étape 4 (recette complète) sera proposée séparément après la fin de l'étape 3. Les autres tâches proposées sont dans `AI_CONTROL/03_TASKS/TASK_BACKLOG.md`.

## 2. Décisions acquises du propriétaire
- Socle apporteurs de la PR n°38 (migration 104) conservé ; la PR n°37 est écartée.
- Première livraison de la Phase 4 : propriétaire apporté et agence cliente. Conflit entre apporteurs : le premier gagne. Validité d'une attribution : 30 jours par défaut, réglable.
- Phase 5 : découpage en lots, du moins risqué au plus risqué ; lot 2 = lecture du journal et écran Owner Center, sans migration (choix du 29/11, fiche TASK-008, réalisé).
- Lot 3 (répartition, 29/11, fiche TASK-011) : restes d'arrondi à IKA SÔ ; répartition sur le montant brut ; remboursement : parts reprises au prorata ; parts en ventilation à part, totaux du journal sur encaissements et remboursements ; commissions d'apporteurs en circuit propre ; aucun produit activé par défaut.
- Lot 4 (portefeuilles, 30/11, fiche TASK-012) : lecture seule d'abord ; commissions d'apporteurs écrites au journal à la validation avec migration 108 pour l'unicité (niveau C) ; commissions déjà validées reprises une seule fois par script contrôlé ; l'apporteur voit son portefeuille, l'équipe tous (permission `economie.commissions`, menu Superadmin) ; identifiant du bénéficiaire = identifiant du partenaire ; remboursement après versement au solde = écriture négative liée.
- Lot 5 (retraits, 01/12, fiche TASK-014) : 9 questions répondues ; étape 1 (migration 109) et étape 2 (migration 110, validation et exécution manuelle) autorisées et fusionnées ; étapes 3 (écrans) et 4 (API fournisseur) non autorisées.

## 3. Points ouverts (décisions du propriétaire)
- Phase 4 : où placer le lien vers `#/apporteur` (aucune entrée de menu) ; inscription via Google, le lien `/?ref=CODE` n'est pas capturé (le prospect peut saisir le code) ; texte du règlement, pièces justificatives, barème appliqué (pays de l'apporteur pour un propriétaire, de la commande pour une agence) ; noms des permissions du programme avec le système `economie.*`.
- Phase 3B : « abonnement actif » = Premium en cours, y compris accordé à la main ; période à partir de la validation ; retour dans le quota après la période ; crédit gardé si refus ; mise à la une = une annonce par achat ; un crédit d'abonnement utilisé garde sa durée entière et n'est pas rendu si l'annonce est retirée.
- Constats non modifiés : le plafond ne compte pas les annonces programmées ; deux envois simultanés peuvent passer sur la dernière place gratuite ; paiements en XOF seulement ; abonnements : avantages agences (§5.2) et états suspendu, résilié, expirant non gérés ; sponsoring par emplacement (§6.2) non géré.
- Journal financier : `provider_ref` d'un remboursement saisi par l'équipe avant la confirmation du fournisseur reste vide (le journal est en ajout seul) ; l'écran l'affiche « non renseignée » ; le corriger demanderait un nouveau type d'écriture, à décider pour un lot ultérieur.
- Journal financier, écran : entrée de menu réservée au Superadmin (un admin délégué `economie.revenus` n'a pas l'entrée, l'API l'accepte) : décider d'un module délégable ou non ; aucun index sur `entry_type`, `currency` ni `beneficiary` (index = migration, niveau C, seulement si la lenteur apparaît ; vaut aussi pour le calcul des soldes de TASK-012).
- Portefeuilles : les commissions validées avant la 108 ou interrupteur `referral_journal` coupé n'entrent pas dans le « disponible » tant que la reprise de l'étape 4 n'a pas été exécutée (le code de reprise est fusionné, son exécution n'est pas confirmée) ; historique limité aux 50 dernières écritures, sans pagination.
- Paiements réels : test de CinetPay et PayDunya avec de vraies opérations, à décider et à faire par le propriétaire (aucun opérateur n'est déclaré disponible tant que ce n'est pas fait, §18 et §34).
- Ordre des lots suivants : retraits (TASK-014) choisi le 2026-12-01 ; suite proposée dans le backlog : transactions immobilières, compléments des abonnements et du sponsoring, phase 6, documents manquants.
- Retraits (TASK-014) : confirmation réglementaire au Mali (versement des commissions, déclaration de ces revenus) à obtenir par le propriétaire auprès d'un comptable ou d'un juriste ; l'agent ne peut pas l'établir ; retraits coupés en attendant.
- Registre `APPROVALS.md` : pas d'entrée pour TASK-012 étapes 1, 3 et 4 (seules la fiche et l'étape 2 y figurent) ; formulations d'accord à confirmer par le propriétaire avant d'être consignées.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6.
- Anciennes branches à supprimer par le propriétaire (existence non revérifiée) : `feature/publication-payante`, `feature/abonnement-ouvre-publication`, `feature/economie-phase-2`.
- Fiche distincte `docs/suivi/ETAT_REPRISE_AGENT_correction_annonces_expired.md` (déplacée de la racine, F-3 de l'audit) : suivi propre aux annonces expirées, en-tête périmé (PR du lot 2 fusionnée, n°43). Conservée telle quelle ; sort à décider (garder, renvoi, archivage).
- Réglages GitHub et choix d'autonomie des agents : `AI_CONTROL/02_RULES/AUTONOMY_LEVELS.md` et `AI_CONTROL/06_GITHUB/GITHUB_WORKFLOW.md`.

## 4. Prochaine tâche
Au 03/12/2026 : tâche en cours = correctifs de la PR n°138 (TASK-019, voir « Mise à jour courante » en tête). Le reste de cette section date du 01/12/2026.
Aucune nouvelle tâche de code n'est autorisée par cette clôture documentaire. TASK-011, TASK-012 et TASK-014 (étapes 1 à 4) sont fusionnées. Les prochaines tâches proposées sont TASK-015 à TASK-018 du backlog, chacune soumise à une autorisation distincte. Avant toute ouverture réelle des retraits : recette navigateur, confirmation réglementaire au Mali par un comptable ou un juriste, exécution de la reprise des commissions selon `docs/REPRISE_COMMISSIONS_JOURNAL.md` après sauvegarde ou branche Neon, puis validation et essais supervisés PayDunya. Les interrupteurs `referral_journal`, `revenue_split`, `payouts`, `payout_manual` et `payout_provider` restent coupés par défaut. Production : migrations 106 à 111 non déclarées déployées. Limites de TASK-011 inchangées : parts écrites en `PARTNER_COMMISSION` sans type de bénéficiaire ; seuls les paiements de commandes sont répartis.

## 5. Fichiers à consulter
`AI_CONTROL/03_TASKS/TASK_BACKLOG.md` ; `AI_CONTROL/03_TASKS/TASK-014_RETRAITS.md` ; `docs/RETRAITS.md` ; `server/services/payouts.js` ; `server/lib/payout-rules.js` ; `server/routes/economy-payouts.js` ; `docs/REPRISE_COMMISSIONS_JOURNAL.md` ; `server/lib/referral-backfill.js` ; `scripts/reprise-commissions-journal.mjs` ; `docs/COMMISSIONS_APPORTEURS_JOURNAL.md` ; `server/services/referral-journal.js` ; `server/services/revenue-split.js` ; `server/lib/split-rules.js` ; `AI_CONTROL/03_TASKS/TASK-011_REPARTITION.md` ; `docs/PORTEFEUILLES.md` ; `AI_CONTROL/03_TASKS/TASK-012_PORTEFEUILLES.md` ; `docs/JOURNAL_FINANCIER.md` ; `docs/PHASE_4_APPORTEURS.md` ; `server/services/wallets.js` ; `public/js/owner/v-wallets.js` ; `server/services/referral.js` ; `server/services/financial-journal.js` ; migrations 104 à 110 ; `SUIVI_EXECUTION.md` (tableau « Système économique ») ; `ARCHITECTURE_MONETISATION.md` (§9 à §11).

## 6. Instructions permanentes
- Avant toute modification : vérifier la branche principale, les PR ouvertes et les branches ; ne pas refaire un travail déjà fusionné.
- Retours arrière de migration du plus récent au plus ancien : 110 (avant 109 : colonnes de validation/exécution et liens financiers), 109 (avant 104 aussi : clé étrangère vers les apporteurs), 108, 107, 106 (avant 101 et 100 : elle lit `ika_payments.currency` et `order_id`, voir `scripts/rollback/LISEZ-MOI.md`), 105, 104, 103, 102, 101, 100, 099, 098, 097.
- Rien sur la branche principale, la base de production ou Render sans autorisation.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check` (sans effet si seuls des fichiers hors de la liste `SHELL` de `public/sw.js` changent, comme `public/js/owner/`).
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Conflit dans cette fiche : ne pas le résoudre dans l'éditeur web ; mettre la branche à jour depuis la branche principale puis réécrire en gardant le contenu des deux côtés.
- Questions au propriétaire : formulaire à choix avec des réponses suggérées.
- Avant toute modification : relire d'abord les fichiers de suivi (cette fiche, `LIVE.md`, `CURRENT_TASK.md`) pour voir si des mises à jour ont été faites, puis continuer selon cette fiche. Mettre cette fiche à jour à chaque tâche effectuée (consigne du propriétaire, 03/12/2026).


## Addendum — TASK-014 étape 4 fusionnée (2026-12-01)
- PR n°92 fusionnée dans `main` le 2026-12-01 à 05:43 UTC ; commit `496fa62a5bbc87afcc34cba0605f3f83a59833ee`.
- Migration additive 111, adaptateur PayDunya PUSH, routes, callback authentifié, statut durable, idempotence, Owner Center et suivi apporteur ; Orange Money Mali uniquement, Wave/Moov manuels.
- CI finale avant fusion : workflow n°1191 sur le HEAD `bfb20c38062e58f244fcde0acce1e9cadaac7556`, `npm ci`, `stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré.
- Aucun secret dans Git, appel API réel, paiement, activation d'interrupteur, recette navigateur ou modification Neon/Render/production. La migration 111 n'est pas déclarée déployée.
- Le mode test n'a aucun endpoint PUSH configuré ; `PAYDUNYA_PAYOUT_MODE=live` reste distinct de `PAYDUNYA_MODE` et exige les clés dédiées et un callback HTTPS. Le fournisseur n'est pas déclaré opérationnel ; la disponibilité d'une sandbox v2 PUSH reste à confirmer auprès de PayDunya.

## Addendum — TASK-015 étape 2 fusionnée (2026-12-01)
- PR n°96 fusionnée par le propriétaire à 16h39 UTC (commit `e22662d`) : migration additive 112 (dossiers, historique, justificatifs), service et API des transactions. CI `main` réussie (run 46693810043). Migration 112 non déployée ; prochaine migration libre : 113.
- Correctif `fix/task-015-test-nettoyage` : échec intermittent de `test/transactions-pg.test.js` (nettoyage de la base temporaire) corrigé ; `npm test` 819/819 sur PostgreSQL 16 en bac à sable.
- Prochaine tâche : TASK-015 étape 3 (interfaces agence/propriétaire et Owner Center), à autoriser. Ordre de priorité proposé par le propriétaire le 01/12 : TASK-015, expirations des annonces, sécurité et sauvegardes, système économique, modules complémentaires, recette finale.


## 03/12/2026 — TASK-019, PR #138 : séparation Particulier/Professionnel
- Extension autorisée par le propriétaire : type de compte `INDIVIDUAL` / `PROFESSIONAL`, rôle métier séparé parmi `BUYER`, `TENANT`, `OWNER`, `AGENCY`, `AGENT`, `BROKER`.
- Implémentation sur `feature/task-019-type-compte` : migration additive 119 + rollback ; champs `account_kind` et `marketplace_role` ; inscription front et validation serveur ; tests unitaires/PostgreSQL ; suivi mis à jour.
- `account_type` historique CLIENT/OWNER/AGENCY reste distinct et continue de piloter les catégories commerciales ; aucune déclaration ne donne de droits ou permissions.
- Empreinte SW corrigée à `ika-so-23e1d85871` au commit `edb5254355db959df606f9fc5d877dc705a97dc2`. Lire le CI du HEAD final après cette correction ; les runs précédents ont échoué sur le seul contrôle d'empreinte et ne valident pas les tests.
- PR #138 non fusionnée ; aucune migration exécutée en production, aucun déploiement ni changement Neon/Render ; recette SMS/navigateur/Android à faire.


### Validation automatisée TASK-019 — 03/12/2026
- CI run `47081659234`, job `144166897189`, HEAD `9790cec379bb6934726ef8cf621237e715a8fe14` : succès.
- `npm ci` réussi ; `stamp-sw:check` réussi (`ika-so-23e1d85871`) ; `npm test` : 863 réussis, 0 échec, 0 ignoré.
- La branche PR #138 contient ensuite des mises à jour documentaires uniquement. Aucun code applicatif modifié après le HEAD testé.
- PR #138 reste non fusionnée ; aucune migration réelle, aucun déploiement, aucun changement Neon/Render ; recette navigateur/Android et SMS réel restent à faire.

- Dépendance de séquencement : PR #134 porte migration 117 ; PR #138 porte 118 et 119. Préserver l'ordre 117 → 118 → 119 et rebaser #138 sur `main` après intégration de #134 ; aucune fusion/migration réelle n'a été faite.


## Mise à jour durable — 12/12/2026 — TASK-049
- Le propriétaire a validé le programme complet progressif, la préproduction et la livraison via GitHub, avec interdiction des opérations destructives et de la production sans autorisation explicite.
- Le HEAD de référence est `8544db02feecdad188d2370f2195457c8c4f8fb9`. TASK-048 / PR #255 est fusionnée ; CI #48924883192 réussie.
- La Phase 0 est déjà couverte par TASK-034 et les rapports du 06/12 et 09/12 ; ne pas la refaire. Le rapport TASK-049 consolide les priorités.
- Prochaine priorité recommandée : reprendre TASK-025 dans le périmètre EXEC-001 encore valide, après relecture de son autorisation ; terminer matrice HTTP staff, tests par rôle et restauration sur PostgreSQL jetable. Ensuite certifier le socle économique isolé et les recettes restantes.
- Aucune migration réelle, opération Render/Neon, production, fusion ou activation commerciale n'est autorisée par la présente mise à jour.


---

## Reprise vérifiée — 12/12/2026

- main : 87b726fbfdbcd1329a42e9112a0e01fb71dd944f.
- TASK-049 / PR #256 fusionnée par le propriétaire ; CI post-fusion #48962221363 réussie.
- Tâche active : TASK-025, branche audit/task-025-matrix-reconciliation-2026-12-12.
- Compteurs du test courant : 226 routes runtime / 225 déclarations statiques / 123 gardes explicites / 102 contrôles service.
- Les anciennes matrices 216/215 et 119/96 sont historiques ; ne pas les recopier comme état courant.
- Priorité : matrice HTTP par rôle et comparaison route → délégation → permission → service → effet SQL → audit.
- EXEC-001 ACTIVE ; pas de fusion, déploiement, migration réelle, production, secret, paiement/message réel ou restauration en production.
