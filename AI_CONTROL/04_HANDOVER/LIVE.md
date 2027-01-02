## 02/01/2027 — délégations Owner Center réparées (branche `fix/delegations-owner-center`, niveau A)
- Cause : `permissionsForModules` non importé dans `owner-delegations.js` ; l'erreur était avalée et aucune délégation ne transmettait de droit.
- Fait : import ; lectures partagées (`dashboard|overview`, `trends|regions`, `incidents|monitoring`, `pipeline|crm`) ; case « Transactions » ajoutée ; écrans « Abonnements » et « Badge Étoile » réservés au Superadmin ; lecture du pipeline sur `analytics.read`.
- Prudence : `contenu.gerer` n'est conféré par aucun module (octroi individuel) ; « agencies » ne confère plus `trust.agency_badge`.
- Effet au déploiement : les délégations déjà enregistrées prennent effet (audit, liste noire, badges, pièces selon le module). Les revoir avant déploiement.
- Tests : 1 428 lancés, 1 426 réussis, 2 échecs `pre-commit-hook` (environnement de l'agent). Essai local par module : seuls 2 bandeaux de « Paiements » restent réservés au Superadmin.
- Ensuite : pas d'appel statistiques sur `audit|settings|homepage|seo` ; refus affiché « Accès réservé » ; « Tout retirer » annonce qu'il n'y a rien à retirer ; case « Statistiques d'abonnements » conservée (délégation retirable).
- Interface Admin : les actions que le serveur refuserait ne sont plus proposées ; « Contacts centralisés » réservé aux membres de la boîte commune. Droits serveur inchangés.
- Suivi des remboursements Premium rétabli dans « Paiements » (Superadmin) : il n’était plus affiché depuis l’unification de la file des demandes. Décision Premium réservée au Superadmin à l’écran, comme au serveur.
- Commandes (détail) et retrait (vérification, validation, versement jusqu’au journal) testés avec le prestataire factice.
- Destinataire de la boîte commune sans module : accès à « Contacts centralisés » seulement, sans appel réservé au Superadmin.
- Non fait : PR, fusion, déploiement. Aucune migration.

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

## 31/12/2026 — cloche « Alertes et invitations » (`fix/cloche-alertes-invitations`)
- Correctif fourni par le propriétaire, appliqué sur `main` `948d3f9` et poussé. Détails : `ETAT_REPRISE_AGENT.md`.
- Tests : 1 319 réussis, 103 ignorés, 0 échec. Reste : essai navigateur, PR et fusion par accord du propriétaire.

## Mise à jour — 29/12/2026 — sécurisation du nettoyage des fichiers orphelins

- Branche dédiée `fix/orphan-files-reference-guards-2026-12-29`, basée sur `Nouvelle/Conception_de_sponsoring`.
- Le script vérifie maintenant la présence de toutes les tables attendues avant simulation ou suppression ; schéma incomplet = arrêt explicite, sans sélection ni suppression.
- Les références `ika_transaction_proofs.file_id` et `ika_publications.image_url` sont intégrées aux mêmes conditions utilisées par simulation et suppression.
- Tests ajoutés : références financières/publications, arrêt fermé si une table manque, et absence de sélection/suppression dans ce cas.
- Aucun fichier de Supabase supprimé, aucune migration, aucune modification de données, aucune opération Render, aucun déploiement, aucune fusion ; `main` intacte.
- PR #396 ouverte vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/396. Premier run CI #52468262724 : Docker et Service Worker réussis ; job tests en échec (1 403 réussis, 1 échec de fixture simulant `information_schema.tables`). Fixture corrigée ; attendre la nouvelle CI. La simulation en base reste bloquée tant que le schéma n'est pas réconcilié.

## 29/12/2026 — réunion des branches et corrections Owner Center (`fix/reunion-owner-center-2026-12-29`, local)
- Demande du propriétaire : corriger en local, puis pousser sur une branche.
- `main` réuni dans `Nouvelle/Conception_de_sponsoring` (la branche que Render déploie) ; conflits réglés en gardant les deux apports.
- Corrigé : TRUST_PROXY (déjà dans main) + journal `proxy_relais` ; migration 151 (quatre buckets privés) ; avertissement sur les sauvegardes non permanentes ; fausse alerte ResizeObserver.
- Niveau C (migration) : fusion par le propriétaire. Après la fusion : remettre Render sur `main`, lire `proxy_relais` et ajuster TRUST_PROXY.

## Mise à jour — 29/12/2026 — documents des demandes annonceur sur Supabase Storage

- PR #391 Badge Étoile fusionnée dans `Nouvelle/Conception_de_sponsoring` (merge `46cabea`) ; CI post-fusion réussie : tests, Docker et Service Worker.
- PR #392 ouverte en brouillon vers la même branche : migration des pièces « Devenir annonceur » vers `private-documents`, lecture avec les permissions existantes, BYTEA vide pour les nouveaux fichiers et compatibilité des anciens fichiers.
- Rétention : suppression Supabase confirmée avant suppression de la référence SQL ; si le stockage échoue ou n'est pas configuré, la pièce reste référencée et la purge est rejouable. Commande manuelle et purge planifiée utilisent le même stockage.
- Tests ajoutés pour upload/lecture, compensation après échec SQL et rétention (succès, échec, BYTEA). CI PR #392 en cours ; ne pas déclarer validé avant résultat final.
- Aucun SQL/migration, aucune purge exécutée, aucun fichier historique déplacé/supprimé, aucun accès ou changement Render/Supabase, aucun déploiement. `main` intacte ; PR #379 de promotion reste séparée et ne doit pas être fusionnée sans validation du propriétaire.

## Mise à jour — 26/12/2026 — Reprise et corrections du sponsoring

- Branche `Nouvelle/Conception_de_sponsoring` issue du dernier `main` connu : `a7f0071f25d158c9029af16d9893209f1c7e7085`. Les changements ne touchent pas `main`.
- Recette WhatsApp : confirmée terminée et vérifiée par le propriétaire le 26/12/2026 ; les anciennes mentions de vérification en attente sont obsolètes.
- Q41 : décision propriétaire confirmée dans `TASK-053` : prolongation manuelle uniquement après échéance. La mention obsolète a été corrigée dans TASK-050 ; le cahier de travail transmis le 12/12/2026 affiche encore « en attente » et nécessitera une version consolidée.
- Routes historiques de création/commande `/me/campaigns` unifiées avec `campaignModeration`, empêchant la création de nouveaux brouillons sans dossier de modération.
- Formats vidéo/carrousel toujours masqués ; destinations téléphone/WhatsApp maintenant acceptées, validées et suivies via redirection serveur.
- Interrupteurs Superadmin ajoutés pour les cinq placements sponsorisés, les neuf surfaces de page du cahier et les colonnes gauche/droite ; les routes publiques respectent ces réglages, y compris le fallback Ville/Quartier. Les filtres Acheter/Louer/Terrains passent actuellement par la page /annonces, sans routes dédiées.
- Accueil et Découvrir : trois colonnes sur grand écran (publicités à gauche, fil central, professionnels boostés certifiés à droite). Sur mobile, les colonnes latérales sont masquées et les publicités/professionnels boostés sont insérés dans le fil. Une offre commerciale distincte PARTNER_BOOST_7D est maintenant préparée : commande et paiement via le moteur commercial existant, activation après paiement confirmé, durée cumulable et remboursement réversible. Elle est réservée aux profils actifs/certifiés et prioritaire dans l'annuaire. Son tarif reste à configurer par le Superadmin ; elle ne peut pas être activée à 0 XOF.
- Les notifications d'approbation distinguent la reprise effective, l'attente de republication, la pause manuelle et la période payée échue ; aucune demande de nouveau paiement n'est envoyée à tort à une campagne déjà payée.
- Migrations additives 147, 148 et 149 avec leurs rollbacks : journal pseudonymisé des clics/contacts/messages, reprise automatique après révision et offre partenaire boostée. 147–149 ne sont pas exécutées ; le statut appliqué sur Supabase n'est pas vérifié et aucune base n'a été modifiée. Le produit partenaire est inactif par défaut, à 0 XOF, et son activation exige un tarif positif.
- Statistiques annonceur avec période, impressions, portée pseudonymisée, clics, contacts initiés attribués, messages internes réellement envoyés, géographie, évolution quotidienne et exports CSV/XLSX/PDF. L'attribution d'un message exige un clic préalable de la campagne par le même navigateur pseudonymisé dans les 7 jours ; ni texte ni identité du visiteur ne sont conservés dans le journal. Les rapports affichent les montants payés, remboursés et nets par devise ; aucun budget prévisionnel ou solde restant n'est inventé. Un clic téléphone/WhatsApp n'est pas présenté comme une conversation réelle.
- CI GitHub : run #52021525696 réussi sur `7f2f6317d30ea901d3e77cb22b243e654d911ce7` : 1 348/1 348 tests, Docker et Service Worker réussis. Les tests ajoutés couvrent le cycle d'achat/activation/remboursement du boost. Les commits suivants ne changent que les documents de suivi ; leur CI est en cours. Recette visuelle desktop/mobile non effectuée.
- Une campagne déjà payée, suspendue pour révision, reprend automatiquement après approbation si la commande reste payée/activée, la période est récupérable et l'annonce liée est publiable. Les pauses manuelles et celles dues à l'annonce restent distinctes ; la durée payée est gelée pendant la revue.
- Suite : décider si le modèle doit stocker un budget prévisionnel et un solde restant ; intégrer vidéo/carrousel avec stockage et rendu adaptés ; finaliser suspensions, notifications et recette desktop/mobile en préproduction.

# Relais IKA SÔ — état vivant

## 29/12/2026 — ancien profil supprimé (`chore/profil-onglet-messages-2026-12-29`)
- PR #386 fusionnée. Accord du propriétaire : retirer l'onglet « Messages », puis supprimer tout le module orphelin `pages/compte-unifie.js` et ses styles.
- Le profil affiché reste `pages/mon-profil.js` : aucun changement visible. Les documents et rapports anciens citent encore le fichier (historique).
- Fusion par le propriétaire.

## 29/12/2026 — Boîte réduite à « Alertes » et « Visites » (`fix/boite-alertes-visites-2026-12-28`)
- PR #385 fusionnée. Demande du propriétaire : retirer complètement (pas masquer ni superposer), sans code en double.
- Icône de message d'en-tête retirée (le bouton flottant est le seul accès) ; sur la messagerie le bouton n'est pas créé ; styles de l'ancienne messagerie de la Boîte supprimés.
- Reste à décider : onglet « Messages » du profil (`compte-unifie.js`), qui liste aussi les conversations.
- Fusion par le propriétaire.

## 28/12/2026 — bouton « Messages » flottant (`feat/bouton-messages-flottant-2026-12-28`)
- Demande du propriétaire : vide à supprimer sur « Visites » ; onglet « Messages » retiré de la boîte et remplacé par un bouton en bas à droite, partout sauf l'Owner Center.
- Cause du vide : `flex: 1 1 16rem` sur `.bx-vh-t` devenait une hauteur quand les éléments sont empilés.
- Tests 1341/1341 ; vérifié dans un navigateur à 385 et 1366 px. Fusion par le propriétaire. Aucune migration, aucun changement Android.

## 28/12/2026 — messagerie plein écran et micro (`feat/messagerie-plein-ecran-2026-12-28`)
- PR #383 fusionnée. Demande du propriétaire : messagerie plein écran façon WhatsApp ; erreur « Could not start audio source » sur son téléphone.
- `#/messages` et `#/boite/:id` : `pages/messagerie.js` ; la boîte `#/boite` garde alertes et visites.
- Micro : autorisation `MODIFY_AUDIO_SETTINGS` ajoutée, APK 1.0.8, erreurs en français. Non testé sur un vrai téléphone.

## 28/12/2026 — boîte de messages sur téléphone et micro (`fix/messages-micro-2026-12-28`)
- PR #382 fusionnée et déployée (migration 147 appliquée).
- Signalé par le propriétaire : boîte coupée à droite sur téléphone ; micro refusé sans chemin vers les réglages (APK installé ancien, sans la permission micro).
- Correctif : largeur de la boîte et saisie, message d'aide, bouton « Ouvrir les réglages » dans l'application, APK 1.0.7. Non testé sur un vrai téléphone.

## 28/12/2026 — branche `Proposition_visite_vocal_Coût_Comparateur`
- Demande du propriétaire : coder les propositions sur cette branche, sauf la langue (bambara). Niveau C (migration, workflow) : fusion par le propriétaire.
- Fait : messages vocaux, badge « Visité sur place », coût d'entrée, comparateur, sauvegarde nocturne, proxy 1 par défaut sur Render, recette, archive du suivi.
- Corrigé au passage : la pièce jointe des messages était perdue avant d'être enregistrée (relais dans `server/services/index.js`). Le défaut existe sur `main`.
- Tests : voir les vérifications de la PR #382.
- Relecture (28/12, demande du propriétaire) : « actions Owner sur une base réelle » échouait le lundi avant 07 h (test dépendant de l'heure, pas la branche) : horloge injectée dans le test. Comparateur : la sélection n'est plus effacée sur coupure réseau ou changement de page. Vocal : micro libéré si l'enregistrement ne démarre pas.
- Non testé : vrai téléphone, APK reconstruit avec le micro, iPhone, exécution réelle de la sauvegarde.
- Ajouté : interrupteurs « Apparence & modules » (vocaux, visites, coût d'entrée, comparateur), activés par défaut. Coupure visible chez le visiteur en une minute au plus (cache des réglages publics).
- Non fait : textes anglais des nouveaux écrans ; bambara (exclu).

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

## Mise à jour — 24/12/2026 — réconciliation PR #359 et recette Owner Center

- PR #359 « Owner Center : bandeaux d'analyse et Clients & prospects » : fusion confirmée le 24/12/2026 ; commit de fusion `b6d6b6994e7ced3139c7e11562b32603ed3101bc`.
- CI post-fusion sur ce commit : run #6396 terminé avec succès ; jobs `test`, `docker`, `service-worker` réussis ; job de tests : 1 324 réussis, 0 échec, 0 ignoré.
- Aucun changement de schéma ou fichier de migration dans la PR #359. Dernière migration repérée dans les suivis : 139 ; application sur Neon non vérifiée.
- Branche documentaire actuelle : `docs/owner-center-reconciliation-recette-2026-12-24`. PR #359 ne doit pas être rouverte ni modifiée.
- Recette préparée dans `AI_CONTROL/03_TASKS/RECETTE_OWNER_CENTER_CLIENTS_PROSPECTS.md` : accès par rôle, périodes, cohérence des métriques, score, confidentialité, lecture seule, responsive et preuves.
- Non fait : déploiement Render, recette authentifiée sur environnement déployé, vérification de données réelles et validation du propriétaire.
- PR documentaire #362 ouverte vers `main`, non fusionnée. Contrôles de statut interrogés : aucun check publié à cet instant. Attendre/contrôler la CI avant toute décision. Ne pas fusionner ni déployer sans autorisation.


## Mise à jour — 27/12/2026 — sponsoring : rapports et prérequis médias
- Vérification : les rapports annonceur CSV, XLSX et PDF existent déjà ; ils présentent les impressions, la portée pseudonymisée, les clics, les contacts attribués, la géographie et le rapprochement payé/remboursé/net.
- Le modèle commercial actuel est un forfait de durée vendu via le catalogue. Il n'existe pas de budget média prépayé ni de mesure de dépense au clic/impression ; le solde restant ne doit donc pas être inventé.
- Vidéo/carrousel restent bloqués : le formulaire téléverse une image unique et le stockage existant est limité aux images/PDF de petite taille en BYTEA. L'intégration correcte exige un stockage média adapté (cible Supabase Storage), upload multi-médias, modération et rendu multi-éléments.
- Tests ajoutés : couverture des colonnes d'accueil (gauche/droite et insertion mobile) et des exports de rapports sans budget fictif. Run #52029555561 réussi : 1 350/1 350 tests, Docker et Service Worker réussis sur le commit de test. CI des commits documentaires suivants en cours.

## Garde-fous
Aucun changement applicatif, aucune migration, aucune opération Neon/Render, aucune donnée de production et aucun paiement réel dans cette étape.

## Mise à jour — 27/12/2026 — pause sponsoring liée aux sanctions
- Décision du propriétaire appliquée dans le code : une sanction annonceur gèle les campagnes sponsorisées payées déjà actives ; la durée payée est récupérée à la levée manuelle ou à l'expiration automatique de la sanction.
- Les blocages automatiques Discover suivent la même protection. Les campagnes déjà en pause manuelle/révision ne sont pas écrasées ; l'approbation de modération et les changements manuels de statut ne contournent pas la sanction.
- Si l'annonce liée reste non publiable, la campagne reste en pause avec son motif d'indisponibilité et le gel continue.
- Migration 150 et rollback protégés préparés ; non exécutés. La CI du commit applicatif est validée ; la PR #371 reste ouverte pour revue.
- Validation CI du commit applicatif `97ca9a0a7bb2ed2de05c2553ae47c4696c72e4a7` : 1 354/1 354 tests réussis, 0 échec, 0 ignoré ; Docker et Service Worker réussis.
- PR #371 ouverte et fusionnable ; la branche est en retard de deux commits sur `main`. Aucun rebase/fusion de synchronisation automatique effectué.
- Migration 150 et rollback préparés uniquement ; aucune migration appliquée et aucun état de base Supabase vérifié.

## Mise à jour — 27/12/2026 — notifications et garde-fous du catalogue
- Demandes de remboursement : notification de réception au client et alerte uniquement aux SUPERADMIN actifs, cohérente avec les permissions financières non délégables. Refus et remboursement confirmé : notification client après commit.
- Échec/expiration d'un paiement de commande : notification client après commit, avec indication de réessayer.
- Le catalogue ne montre plus de produits payants lorsque le paiement en ligne est fermé ou que le fournisseur ne peut pas encaisser le produit. Devise non XOF et montant supérieur à 5 000 000 FCFA : offre masquée et commande refusée avant insertion. Les offres gratuites restent utilisables sans fournisseur ; les produits PERCENT ne sont pas achetables.
- Les formules agence suivent également l'interrupteur de paiement en ligne.
- CI du commit `b481bee0956b4c1122cd0cc061166a79501490c2` : 1 358/1 358 tests, zéro échec/ignoré ; Docker et Service Worker réussis.
- Aucun changement de prix commercial, aucune migration exécutée, aucune opération sur Supabase/Neon/Render. Migration 150 toujours préparée uniquement.

## Reprise — audit fonctionnel approfondi du sponsoring (27/12/2026)
- Parcours de compatibilité unifié déjà en place : les anciennes routes `/me/campaigns` et `/me/campaigns/:id/sponsorship-order` appellent le service de modération ; elles ne créent plus de campagne directement hors dossier de modération.
- Contrôles par emplacement déjà présents dans `v-customize.js` et `sponsored_placements` : slots de campagnes, colonnes gauche/droite et surfaces de page. Le premier audit les avait classés à tort « non trouvés » ; aucune duplication à créer.
- Les rapports annonceur CSV/XLSX/PDF sont déjà implémentés, avec données d'impressions, portée pseudonymisée, clics, contacts attribués, messages réellement envoyés, géographie et montants payés/remboursés. Le budget restant est affiché comme indisponible car le système n'a pas de budget média prépayé.
- Destinations PHONE/WHATSAPP : validation côté service, redirection contrôlée `tel:`/`wa.me`, événements et déduplication de clics. Les métriques distinguent les clics de contacts effectivement établis.
- Vidéo/carrousel : toujours non disponibles dans cette branche. Le stockage BYTEA reste limité à JPEG/PNG/WebP/PDF de 2 Mo et le formulaire ne téléverse qu'une image. Il faut un stockage média adapté, les métadonnées, le contrôle d'accès, l'upload multi-fichiers, la modération et le rendu avant de les activer.
- Correctif fonctionnel livré sur la branche : la resoumission après demande de corrections préremplit maintenant le texte, l'annonce liée, le CTA, l'emplacement, le territoire et le ciblage ; l'annonceur peut modifier le texte publicitaire avant de soumettre la nouvelle révision.
- Migrations 147 à 150 et leurs rollbacks inspectés ; 150 est la dernière migration connue. L'état appliqué sur la nouvelle Supabase n'est pas vérifié. Aucun nouveau SQL ni aucune opération base n'a été exécuté.
- Cinq commits `main` en retard restent à examiner. L'ajout VIDEO/CAROUSEL présent sur `main` est incomplet : aucune prise en charge du binaire vidéo/carrousel dans le stockage et l'activateur continue de refuser ces formats et PHONE/WHATSAPP. Ne pas fusionner ces lignes UI isolément.
- Aucun déploiement Render, aucun accès Neon/Supabase, aucun paiement réel.
- Validation CI de la correction de resoumission : run #52146594628, commit `d4cabc9e0e8bdec00c55f9a47c0ee85e774eeddb` : 1 358/1 358 tests réussis, aucun échec/ignoré ; Docker et Service Worker réussis.
- Branche `Nouvelle/Conception_de_sponsoring` : 259 commits en avance, 5 en retard sur `main` ; PR #371 ouverte et fusionnable. Aucun rebase/merge automatique, aucune fusion ni déploiement.

- 27/12 : la préparation prématurée de Supabase Storage / migration 151 a été retirée dans la PR #375 avant toute application. La base n'a pas été contactée ; reprendre après audit du nouveau projet Supabase et de son état de migrations.
- Écart financier à traiter après décision métier : les remboursements partiels fournisseurs sont journalisés puis ignorés pour traitement manuel ; le flux interne rembourse intégralement et termine la campagne. Le cahier demande un prorata fondé sur la diffusion réelle, mais le forfait actuel ne définit ni unité de livraison facturable ni objectif d'impressions.

## Mise à jour — 28/12/2026 — vidéo sponsoring avec image poster
- Choix utilisateur confirmé : chaque vidéo publicitaire doit avoir une image poster distincte.
- Travail isolé sur `feature/sponsoring-video-media-2026-12-27`, basé sur `Nouvelle/Conception_de_sponsoring` ; `main` reste intacte.
- En cours : formulaire MP4/WebM + poster obligatoire, limite 50 Mo, upload authentifié vers Supabase Storage privé, attachement au dossier de modération, aperçu modérateur/annonceur et rendu public avec lecture HTTP Range.
- Le service refuse la création d'une campagne vidéo si le stockage privé n'est pas configuré ; aucune campagne incomplète n'est créée dans ce cas.
- Tests ajoutés ; CI, revue des diffs et ouverture de PR vers `Nouvelle/Conception_de_sponsoring` à effectuer.
- Aucune migration, opération DB, création de bucket, modification de secret ou déploiement.

- Protection complémentaire : démarrage de la modération bloqué si une campagne VIDEO n'a pas encore vidéo + poster ; l'annonceur peut relancer l'ajout depuis la carte de campagne sans créer de doublon.
- Upload binaire limité côté serveur à 50 Mo, MP4/WebM contrôlés par signature dans l'adaptateur, lecture publique HTTP Range. Aucun changement de migration.
- Le premier CI a identifié l'absence d'Express.raw dans le contexte de tests ; remplacement par un lecteur de flux natif borné. Dernière exécution CI en cours.

- Stabilisation du test d'intégration « résumé hebdomadaire » : horloge injectable avec valeur par défaut inchangée, afin que le test ne dépende plus de l'heure d'exécution du pipeline. CI complet relancé sur la dernière version.
