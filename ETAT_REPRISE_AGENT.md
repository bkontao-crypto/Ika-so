# État de reprise — référence courante

## 31/12/2026 — profil vu depuis une annonce aligné sur « Mon profil » (branche `fix/ui-profil-annonceur`)
- PR #403 (formulaire d'alerte) : fusionnée dans `main`.
- Demande du propriétaire : `#/annonceur/:id` identique à `#/profil`.
- Fait : même en-tête (couverture, photo, actions, badges), même barre d'onglets (surplus dans « ••• », sans barre de défilement) et mêmes cartes ; chiffres du profil en badges ; carte « Mon espace » en double retirée. Données et droits inchangés, aucune commande de modification pour les visiteurs.
- Fichiers : `public/js/pages/advertiser.js`, `public/css/profil.css`, `public/sw.js` (tampon), `test/advertiser-profile-page.test.js`.
- Tests : 1 422 lancés, 1 317 réussis, 103 ignorés, 2 échecs `pre-commit-hook` (déjà présents sur `main` dans l'environnement de l'agent).
- Non fait : essai dans un navigateur, fusion, déploiement. Aucune migration.
- Livraison : `ENVOYER_PROFIL_ANNONCEUR.bat` (autonome), à lancer par le propriétaire.

## 31/12/2026 — formulaire d'alerte modernisé (branche `fix/ui-formulaire-alerte`)
- Demande du propriétaire : interface plus claire et responsive sur `#/alertes`.
- Fait : en-tête séparé (une seule cloche), formulaire en 4 sections, durées rapides 7/30/90 jours, résumé en direct avant envoi ; 1 colonne sur téléphone. Fichiers : `public/js/pages/alertes.js`, `public/css/alertes.css`. API inchangée, aucune migration.
- Tests : 1 422 lancés, 1 317 réussis, 103 ignorés, 2 échecs dans `test/pre-commit-hook.test.js` (environnement de l'agent).
- Non fait : essai dans un navigateur, fusion, déploiement.
- Livraison : `ENVOYER_FORMULAIRE_ALERTE.bat` autonome (copie temporaire du dépôt, patch intégré, envoi de la branche), sans dossier du projet ; à lancer par le propriétaire ; non essayé sous Windows.

## 31/12/2026 — accès à la boîte « Alertes et invitations » (branche `fix/cloche-alertes-invitations`)
- Cause : plus de bouton visible vers `#/boite` depuis la refonte de la messagerie.
- Correction : cloche dans l'en-tête avec compteur (hors messages) ; menu : « Messages » et « Alertes et invitations » séparés ; cache SW retamponné.
- Tests (suite relancée avant envoi) : 1 422 lancés, 1 319 réussis, 103 ignorés, 0 échec.
- Branche poussée sur GitHub. Non fait : essai dans un navigateur, fusion, déploiement. Aucune migration.

## Mise à jour — 28/12/2026 — branche des propositions (non fusionnée)
- Branche `Proposition_visite_vocal_Coût_Comparateur` : messages vocaux, visite sur place, coût d'entrée, comparateur (avec interrupteurs), sauvegarde nocturne, proxy par défaut sur Render, recette, archive du suivi.
- Migration 147 non appliquée en production. Détails et reste à faire : `AI_CONTROL/04_HANDOVER/LIVE.md`.

## Mise à jour — 27/12/2026 — APK : connexion Google (en attente du propriétaire)
- PR #373 fusionnée. Branche `fix/apk-google-2026-12-27` depuis `main` `0cbc91e`. Préparé, APK non reconstruit.
- Cause : `GOOGLE_WEB_CLIENT_ID` vide à la construction ; signature différente à chaque construction.
- Workflow : clé fixe lue dans le secret `ANDROID_KEYSTORE_B64` ; version 1.0.6 (code 7).
- Attendu du propriétaire : client OAuth Android (`com.ikaso.app.debug`, SHA-1 `FB:74:79:62:62:EC:DF:CB:FD:BB:DD:A0:3D:72:44:3F:96:3E:8F:B6`), ajout du secret, ID client Web.
- 27/12 : secret ajouté ; APK 1.0.6 construit et vérifié (SHA-1 attendu, ID client Web, nouvelle adresse). Reste : fusion, essai de la connexion Google sur téléphone.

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

## 6. Instructions permanentes
- Avant toute modification : vérifier la branche principale, les PR ouvertes et les branches ; ne pas refaire un travail déjà fusionné.
- Retours arrière de migration du plus récent au plus ancien : 110 (avant 109 : colonnes de validation/exécution et liens financiers), 109 (avant 104 aussi : clé étrangère vers les apporteurs), 108, 107, 106 (avant 101 et 100 : elle lit `ika_payments.currency` et `order_id`, voir `scripts/rollback/LISEZ-MOI.md`), 105, 104, 103, 102, 101, 100, 099, 098, 097.
- Rien sur la branche principale, la base de production ou Render sans autorisation.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check` (sans effet si seuls des fichiers hors de la liste `SHELL` de `public/sw.js` changent, comme `public/js/owner/`).
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Conflit dans cette fiche : ne pas le résoudre dans l'éditeur web ; mettre la branche à jour depuis la branche principale puis réécrire en gardant le contenu des deux côtés.
- Questions au propriétaire : formulaire à choix avec des réponses suggérées.
- Avant toute modification : relire d'abord les fichiers de suivi (cette fiche, `LIVE.md`, `CURRENT_TASK.md`) pour voir si des mises à jour ont été faites, puis continuer selon cette fiche. Mettre cette fiche à jour à chaque tâche effectuée (consigne du propriétaire, 03/12/2026).

## Historique
- Avant le 23/12/2026 : `docs/suivi/ARCHIVE_ETAT_REPRISE_AGENT_avant_2026-12-23.md`.
