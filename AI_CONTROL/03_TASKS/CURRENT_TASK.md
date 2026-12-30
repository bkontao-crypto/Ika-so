# Tâche courante — Finalisation fonctionnelle du sponsoring IKA SÔ (26/12/2026)

- Branche de travail : `Nouvelle/Conception_de_sponsoring`, issue du dernier `main` connu (`a7f0071f25d158c9029af16d9893209f1c7e7085`). Les corrections restent sur cette branche ; ne pas modifier `main`.
- Le propriétaire a confirmé le 26/12/2026 que la recette WhatsApp est terminée et vérifiée. Les anciennes mentions « aperçu réel à vérifier » ci-dessous sont historiques et ne bloquent plus la tâche.
- Q41 : la décision validée est la prolongation **manuelle uniquement après échéance**, conformément à `TASK-053_PROLONGATION_MANUELLE_PUBLICITE.md`. La mention obsolète a été corrigée dans TASK-050 ; le cahier de travail transmis le 12/12/2026 conserve encore « en attente » et nécessitera une version consolidée.
- Corrections effectuées sur cette branche :
  - les anciennes routes `POST /me/campaigns` et `POST /me/campaigns/:id/sponsorship-order` délèguent désormais au workflow unique `campaignModeration`, au lieu de créer des campagnes sans dossier de modération ;
  - les formats vidéo/carrousel restent masqués et refusés à la soumission ; les destinations téléphone/WhatsApp sont maintenant acceptées, validées et diffusées via redirection suivie ;
  - un onglet Superadmin « Emplacements publicitaires » permet de couper séparément les cinq placements de diffusion, les neuf surfaces de page du cahier et les deux placements latéraux existants ;
  - le moteur public respecte ces interrupteurs, y compris le fallback Ville sur Quartier ;
  - migration additive 147 préparée après lecture de 146 et de son rollback : journal des clics (lien/téléphone/WhatsApp), clics de contact attribués à une annonce liée, dimensions géographiques des impressions ;
  - statistiques annonceur par période : impressions, portée pseudonymisée, clics, contacts initiés attribués, messages internes réellement envoyés, géographie et évolution quotidienne ; exports CSV, XLSX et PDF disponibles. Les clics téléphoniques/WhatsApp ne prouvent pas un appel ou une conversation aboutis ;
  - les messages sont attribués seulement après un clic de la campagne par le même navigateur pseudonymisé dans les 7 jours ; chaque message effectivement enregistré est compté, sans conserver son texte ni l'identité du visiteur ;
  - une campagne déjà payée et mise en pause pour révision est automatiquement reprise après approbation, avec gel de sa durée pendant la revue ; la reprise ne se produit pas si l'annonce liée est toujours indisponible, si la commande n'est plus payée/activée ou si la période était déjà échue ;
  - Accueil et Découvrir structurés en trois colonnes sur grand écran : publicités à gauche, fil central, professionnels boostés certifiés à droite ; sur mobile, les colonnes latérales disparaissent et les contenus sponsorisés/boostés sont insérés dans le fil ;
  - interrupteurs Superadmin indépendants pour les colonnes gauche et droite, avec contrôle côté serveur ;
  - offre commerciale distincte PARTNER_BOOST_7D : mise en avant du profil professionnel actif et certifié, commande via le moteur commercial existant, paiement confirmé avant activation, cumul des durées et retrait de la durée accordée en cas de remboursement ; priorité d'affichage distincte de la mise à la une d'une annonce ; tarif à configurer par le Superadmin avant activation ;
  - notifications d'approbation corrigées : reprise effective, attente de republication, pause manuelle et période payée échue sont distinguées ; le message ne réclame plus à tort un nouveau paiement pour une campagne déjà payée.
- Migrations : 147 (événements de clic/contact/message), 148 (reprise après révision) et 149 (offre partenaire boostée) avec leurs rollbacks sont préparées après vérification de 146 et des retours arrière précédents. Les migrations 147–149 ne sont pas exécutées ; l'état appliqué sur la nouvelle Supabase n'est pas accessible/vérifié. Aucune base n'a été modifiée.
- Migration 149 : offre PARTNER_BOOST_7D inactive par défaut, 0 XOF tant que le Superadmin ne fixe pas un tarif positif ; l'activation commerciale est refusée tant que le tarif est nul. Le rollback refuse si une commande ou une mise en avant a déjà été utilisée.
- CI : run #52021525696 réussi sur le SHA `7f2f6317d30ea901d3e77cb22b243e654d911ce7` : 1 348/1 348 tests, Docker et Service Worker réussis. Les trois tests ajoutés couvrent l'éligibilité, l'activation après paiement et le retrait de durée lors du remboursement. Les commits suivants ne modifient que les documents de suivi ; leur CI est en cours.
- Rapports : les exports CSV, XLSX et PDF couvrent déjà les indicateurs de performance, la géographie et le rapprochement financier (payé, remboursé, net). Le budget restant est explicitement indiqué comme non défini ; aucun montant n'est inventé. Tests de non-régression ajoutés pour ces exports et pour les colonnes publicitaires de l'accueil ; run #52029555561 réussi : 1 350/1 350 tests, Docker et Service Worker réussis sur le commit de test. Les commits documentaires suivants ont une CI en cours.
- Modèle commercial : les campagnes sont actuellement vendues par forfait de durée via le catalogue ; il n'existe pas de budget média prépayé ni de dépense opérationnelle calculée à l'impression/clic. Ne pas afficher de « solde restant » tant qu'un modèle de facturation au budget n'est pas décidé.
- Vidéo/carrousel : toujours bloqués. Le formulaire actuel ne téléverse qu'une image et le stockage applicatif existant limite les médias à des images/PDF de petite taille en BYTEA ; une intégration vidéo/carrousel exige d'abord un stockage média adapté (cible Supabase Storage) et un rendu multi-éléments. Ne pas activer les formats par simple ajout dans la liste.
- Prochaines corrections : terminer l'audit des plafonds tarifaires, suspensions, remboursements et notifications ; préparer l'intégration média après validation de l'architecture de stockage ; recette visuelle desktop/mobile et préproduction.
- Limites connues : les routes dédiées Acheter/Louer/Terrains n'existent pas encore (la page /annonces porte actuellement ces filtres) ; l'offre PARTNER_BOOST_7D reste inactive jusqu'à la configuration d'un tarif positif par le Superadmin ; les rapports affichent les montants payés, remboursés et nets, mais pas de budget prévisionnel/solde restant ni de dépenses opérationnelles ; la recette visuelle réelle desktop/mobile n'est pas réalisée.
- PR #370, qui ciblait `main` trop tôt, a été fermée sans fusion. PR #371 est ouverte vers `main` pour revue ; aucune fusion ni déploiement sans validation explicite du propriétaire.
- Aucun déploiement, aucune fusion, aucune opération Render/Neon/Supabase et aucun paiement réel n'ont été effectués.

---

# Tâche courante — Aperçu WhatsApp des annonces partagées (25/12/2026)

## 28/12/2026 — propositions (branche `Proposition_visite_vocal_Coût_Comparateur`)
Code poussé, en attente de relecture et de fusion par le propriétaire. Reste : essai sur téléphone (`docs/recette-telephone.md`), secrets de sauvegarde.

- Demande du propriétaire du 25/12/2026 : corriger l'aperçu WhatsApp des annonces partagées. Branche `fix/partage-annonce-apercu-2026-12-25`, depuis `main` `720d1b59` (PR #364 fusionnée et déployée, migration 144 appliquée).
- Cause : le partage envoyait `/#/annonce/…`, que le serveur ne reçoit pas. Il envoie maintenant `/a/:id` (page avec photo, titre, prix). Sans `PUBLIC_URL`, l'adresse de l'image suit le https annoncé par l'hébergeur. Aucune migration.
- Essai navigateur local : lien partagé, balises `og:` présentes, bouton « Contacter » ramène à la fiche. Aperçu réel dans WhatsApp : à vérifier par le propriétaire après fusion. Les publications « Découvrir » gardent une adresse `#/` (pas de page dédiée).

---

## Tâche précédente : suivi des prospects (PR #364, fusionnée le 25/12/2026)

- Demande du propriétaire du 25/12/2026 : « Mettre en place tout » (7 propositions). Branche `feat/owner-actions-clients-2026-12-25`, depuis `main` `d4377480` (PR #363 fusionnée).
- Niveau C : **migration 144** (additive, retour arrière `scripts/rollback/144_…`) : `ika_crm_pipeline.follow_up_at`, `user_id` ; table `ika_staff_preferences` (RLS). Fusion par le propriétaire. **Render déploie automatiquement `main` et le serveur applique alors la migration sur la base réelle** : sauvegarde à vérifier avant de fusionner.
- Fait : export CSV inscrit au journal ; bouton « Suivre » (prospect → CRM, sans copier le téléphone) et date de relance ; « À faire aujourd'hui » sur la vue générale ; résumé hebdomadaire (désactivé par défaut) ; tri des tableaux sur téléphone ; préférences liées au compte.
- Vérification en ligne (lecture seule) : déploiement Render de `d4377480` « live » ; base Supabase `Ika_So` à la migration 143 ; `IKA_SO_TEST` sans table `_migrations`. Journal Render : `TRUST_PROXY` absent (compteurs anti-abus communs à tous les visiteurs) et `BACKUP_DIR` absent (sauvegardes sur disque éphémère). Non modifiés.
- Essai de charge local (50 000 comptes, 20 000 annonces, 1 million d'événements) : écrans sous 0,7 s, sauf observatoire 1,3 s et « Clients & prospects » 1,0 à 2,7 s. Pas de correction jugée nécessaire.
- Tests locaux : 1328/1329 (échec `restore-check` déjà connu) ; Chromium 1366 et 390 px sans erreur.
- Non vérifié : envoi réel d'e-mail (non configuré) ; recette du propriétaire. Offre gratuite Render : si le serveur dort, le résumé part à son réveil.
- Prochain numéro de migration libre : 145.

---

## Tâche précédente : contrôles communs par groupe (PR #363, fusionnée le 25/12/2026)

- Demande du propriétaire (« un groupe d'écrans à la fois jusqu'à la fin, puis je fusionnerai »). Branche `ui/owner-center-controles-2026-12-25`, depuis `main` `fb661e76` (la PR #359 est déjà fusionnée). PR vers `main`, non fusionnée.
- Sur les 8 groupes : barre d'onglets du groupe, « Vue du groupe », favoris, actualisation. Tableaux : filtre, tri, pagination, colonnes masquables ; export CSV pour le Superadmin seulement. Préférences (densité, analyse affichée, période, lignes par page), conservées dans le navigateur.
- Corrigés à la relecture : courbes hors des cartes, fil d'Ariane sur deux lignes, maison du bandeau déplacée, indicateurs des expirations empilés, grille des comptes.
- Aucune migration, aucune route ni droit modifiés.
- Tests locaux : 1325/1326 (échec `restore-check` déjà connu). Chromium 1366 et 390 px, 61 pages : aucune erreur, aucun débordement de page. Données de démonstration seulement.
- Limites : sur téléphone les tableaux sont en cartes, sans tri par en-tête ; l'export CSV n'est pas journalisé ; performance sur gros volume non mesurée ; recette du propriétaire et déploiement non faits.

---

## Tâche précédente (24/12/2026)

- Dépôt : `bkontao-crypto/Ika-so`.
- Autorisation : demande explicite du propriétaire du 24/12/2026 : « terminer la réconciliation documentaire, puis préparer une recette fonctionnelle du nouvel écran Clients & prospects ».
- Niveau : A (documentation uniquement). Aucune autorisation de fusion, déploiement, opération Neon/Render ou modification applicative.
- Branche de travail : `docs/owner-center-reconciliation-recette-2026-12-24`, créée depuis `main`.
- PR #359 : fusionnée le 24/12/2026, commit de fusion `b6d6b6994e7ced3139c7e11562b32603ed3101bc`.
- CI post-fusion #6396 : succès ; `test`, `docker`, `service-worker` réussis ; tests : 1 324/1 324, 0 échec, 0 ignoré.
- PR #359 : aucune migration ni changement de schéma. Dernière migration identifiée dans les suivis : 139 ; état d'application sur Neon non vérifié.
- Recette fonctionnelle préparée : `AI_CONTROL/03_TASKS/RECETTE_OWNER_CENTER_CLIENTS_PROSPECTS.md`.
- PR documentaire #362 ouverte vers `main`, non fusionnée ; SHA de tête `4b6c5468be31a5cf59b0c6f010cd4d87458f947b`. Aucun statut CI n'est encore publié sur ce SHA au dernier contrôle.
- À faire : surveiller la CI de la PR #362 ; recette authentifiée après confirmation du déploiement, avec comptes de test séparés.
- Interdictions pour cette tâche : ne pas modifier le code applicatif, ne pas créer de migration, ne pas fusionner, ne pas déployer, ne pas accéder à Neon/Render ni aux données réelles.
- Fin de tâche documentaire non déclarée tant que la PR documentaire et sa CI ne sont pas vérifiées.

---

## Tâche active — Conception du sponsoring IKA SÔ (27/12/2026)

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche de travail : `Nouvelle/Conception_de_sponsoring`. Aucun changement direct sur `main`.
- PR de revue : #371, ouverte ; aucune fusion ni aucun déploiement autorisé.
- Décision du propriétaire : toute campagne sponsorisée déjà active est mise en pause lorsqu'un compte annonceur est restreint ou banni ; sa durée payée est gelée et récupérée à la levée de la sanction.
- Corrections : pause/reprise transactionnelles lors des sanctions manuelles, des blocages automatiques Discover et de l'expiration d'une sanction temporaire ; reprise uniquement des campagnes portant le motif `ACCOUNT_RESTRICTED`, avec prolongation de `ends_at` et cumul de `paused_duration_ms`.
- Une campagne déjà en pause manuelle ou en révision conserve son motif. Une approbation de modération ne peut pas relancer une campagne pendant une sanction. La reprise manuelle est bloquée tant que le compte reste restreint.
- Si l'annonce liée est toujours cachée ou expirée à la levée de sanction, la campagne reste en pause avec le motif de disponibilité correspondant ; sa durée payée reste gelée.
- Migration préparée : `150_campaign_account_sanction_pause.sql` ; rollback protégé : `scripts/rollback/150_campaign_account_sanction_pause_down.sql`. Migration non exécutée ; état de la nouvelle Supabase non vérifié.
- Tests ajoutés : règles de sanction, blocage automatique Discover, non-reprise après approbation sous sanction et intégration PostgreSQL couvrant le rollback transactionnel, la levée manuelle et l'expiration automatique.
- CI du commit applicatif validée : 1 354/1 354 tests réussis, zéro échec et zéro test ignoré ; Docker et Service Worker réussis.
- Validation CI du commit applicatif `97ca9a0a7bb2ed2de05c2553ae47c4696c72e4a7` : succès ; 1 354/1 354 tests, 0 échec, 0 ignoré ; jobs Docker et Service Worker réussis.
- La PR #371 reste ouverte et fusionnable ; `main` a avancé de deux commits depuis la base de cette branche. Ne pas fusionner automatiquement.

- Aucun accès Neon/Render, aucune migration appliquée, aucun paiement réel, aucune donnée de production.

## Complément — commandes, remboursements et notifications (27/12/2026)
- Les offres payantes du catalogue sont masquées tant que le fournisseur ou l'interrupteur de paiement en ligne est fermé ; la création directe d'une commande payante est également refusée.
- Une offre payante n'est exposée que si le fournisseur accepte sa devise et son montant (XOF, 5 000 000 FCFA maximum par commande avec le fournisseur actuel). Une commande GNF ou au-dessus du plafond est refusée avant insertion. Les produits gratuits restent disponibles sans fournisseur. Les produits de commission PERCENT ne sont pas des offres achetables.
- Les formules agence suivent le même interrupteur de paiement : elles ne sont pas affichées lorsque l'encaissement en ligne est fermé.
- Demande de remboursement : accusé au client et alerte aux seuls SUPERADMIN habilités. Refus : motif notifié au client. Remboursement confirmé : notification après commit. Paiement refusé/expiré : notification après commit avec possibilité de réessayer.
- Tests PostgreSQL complétés pour les notifications persistées, le ciblage Superadmin, les devises/plafonds, le filtrage des offres payantes et la préservation des offres gratuites.
- CI du commit `b481bee0956b4c1122cd0cc061166a79501490c2` : **1 358/1 358 tests réussis**, zéro échec, zéro ignoré ; Docker et Service Worker réussis.
- Plafond catalogue général (1 000 000 000 unités) conservé comme règle commerciale distincte ; plafond fournisseur (5 000 000 XOF) appliqué au parcours de paiement en ligne, sans modifier les prix configurés.
- Aucune migration nouvelle pour ces corrections ; migration 150 reste préparée et non exécutée. Aucune opération sur Supabase, Neon ou Render.

## Reprise de l'audit sponsoring — 27/12/2026
- Réconciliation du constat initial : les routes historiques `/me/campaigns` et `/me/campaigns/:id/sponsorship-order` délèguent déjà au workflow unique `campaignModeration` ; les anciennes méthodes de création directe subsistent dans le service, mais ne sont plus utilisées par ces routes.
- Les interrupteurs individuels existent déjà dans Personnalisation du site > Emplacements publicitaires : cinq placements sponsorisés, colonnes latérales gauche/droite, surfaces et pages. Ne pas recréer ce réglage.
- Les statistiques annonceur et exports CSV/XLSX/PDF existent déjà : impressions, portée pseudonymisée, clics, clics téléphone/WhatsApp, contacts attribués, messages réellement envoyés, géographie et rapprochement payé/remboursé/net. Le budget restant est explicitement indisponible car le modèle commercial actuel facture des forfaits de durée, pas un budget média prépayé.
- Téléphone et WhatsApp sont pris en charge côté service, redirection et événements. Un clic WhatsApp n'est jamais présenté comme une conversation établie.
- Vidéo et carrousel restent non livrables : la branche de travail n'autorise que IMAGE/BANNER/SPONSORED_POST ; l'upload et le rendu restent image unique, 2 Mo, stockage BYTEA. La simple activation des options dans le formulaire sans stockage, modération et rendu adaptés serait incorrecte.
- Défaut corrigé : lors d'une demande de corrections, le formulaire de resoumission n'affichait pas les champs existants (texte, annonce liée, emplacement, ciblage et CTA). `listMine` expose maintenant ces champs et le formulaire les préremplit ; le texte publicitaire peut être corrigé puis soumis à une nouvelle modération.
- Tests de régression ajoutés dans `test/campaign-moderation-ui.test.js`. CI du nouveau commit à vérifier avant de déclarer la correction validée.
- Migrations métier validées : 147 à 150 ; la tentative de préparation 151 pour Supabase Storage est retirée par la PR #375, car l'état réel de la nouvelle base n'est pas audité. Aucune migration n'a été appliquée et aucune base n'a été contactée. Ne pas recréer de migration avant cet audit.
- Les cinq commits de `main` en retard sont à réconcilier sélectivement : la version `main` expose VIDEO/CAROUSEL dans le formulaire et l'allowlist, mais le stockage reste image/PDF 2 Mo et l'activateur continue de refuser VIDEO/CAROUSEL ainsi que PHONE/WHATSAPP. Ne pas reprendre ces changements incomplets tels quels.
- Validation finale de la correction de resoumission : CI #52146594628 sur `d4cabc9e0e8bdec00c55f9a47c0ee85e774eeddb` réussie ; 1 358/1 358 tests, 0 échec, 0 ignoré ; jobs Docker et Service Worker réussis.
- État de synchronisation au même commit : 259 commits en avance et 5 en retard sur `main` ; PR #371 ouverte et fusionnable. Aucun rebase, merge, fusion de PR ou déploiement effectué.

- Écart financier confirmé pendant l'audit : le webhook ignore les remboursements partiels (audit manuel uniquement) ; le parcours de remboursement interne ne gère que le remboursement complet et clôture la campagne. Le cahier exige un remboursement partiel calculé selon la diffusion réellement délivrée. Aucun montant de diffusion facturable ou objectif d'impressions n'est défini par le modèle actuel de forfaits temporels : ne pas inventer de calcul ni créer de migration avant décision métier et audit Supabase.


## Sous-tâche — intégration vidéo avec poster (28/12/2026)
- Autorisation utilisateur : choix confirmé de la recommandation « vidéo accompagnée d'une image poster ».
- Branche dédiée : `feature/sponsoring-video-media-2026-12-27`, créée depuis `Nouvelle/Conception_de_sponsoring`. Aucun changement sur `main`.
- Implémentation en cours : format VIDEO, upload MP4/WebM authentifié (50 Mo maximum) vers le bucket Supabase privé, rattachement au dossier de modération, accès média public uniquement pour campagne active/payée/dans sa période, prise en charge HTTP Range pour la lecture et affichage vidéo dans la file de modération, l'espace annonceur et les placements publics.
- Le formulaire impose une image poster JPEG/PNG/WebP de 2 Mo maximum pour toute vidéo. Les campagnes VIDEO sans fichier vidéo sont refusées ; si le stockage privé n'est pas configuré, la campagne n'est pas créée.
- Aucun schéma ni migration modifiés ; migration 150 reste la dernière connue. Aucun bucket, secret, environnement, base ou déploiement modifié.
- Tests dédiés ajoutés ; CI et revue finale de la PR restent à faire. Ne pas fusionner sans autorisation explicite.

- Garde-fou ajouté : la modération ne peut pas démarrer tant que le format VIDEO n'a pas son fichier vidéo et son poster. Si le téléversement échoue après la création, l'annonceur dispose d'une action « Joindre la vidéo » sur la carte de campagne, sans recréer une campagne.
- Le serveur borne le flux binaire à 50 Mo, vérifie le type MIME et laisse l'adaptateur Supabase contrôler la signature réelle du fichier. Le lecteur public accepte les requêtes HTTP Range.
- Le premier CI a révélé un parseur Express non disponible dans les tests ; remplacé par un lecteur de flux borné natif. La dernière exécution CI est en cours ; ne pas ouvrir/merger la PR avant son résultat final.

- Un échec CI résiduel provenait du test existant du résumé hebdomadaire, dépendant de l'heure réelle du lundi avant 07 h UTC. Une horloge injectable a été ajoutée au constructeur de services (comportement par défaut inchangé) et le test fixe désormais son heure pour être déterministe.
- Nouvelle exécution CI complète à attendre avant ouverture de la PR.


---

## Migration de stockage — pièces des demandes annonceur (29/12/2026)

- Autorisation : poursuite de la migration de l'ensemble des fichiers applicatifs vers Supabase Storage, déjà demandée par le propriétaire ; lot isolé, branche dédiée, PR vers `Nouvelle/Conception_de_sponsoring`, fusion réservée au propriétaire.
- Branche : `feature-advertiser-documents-supabase-storage-2026-12-29`, créée depuis le HEAD `46cabeaad6337b6cae84082281a5a6aac543e735`.
- PR #392 : https://github.com/bkontao-crypto/Ika-so/pull/392 (brouillon, non fusionnée).
- Pièces « Devenir annonceur » : upload dans `private-documents`, pointeur `supabase:<bucket>/<objectKey>`, BYTEA vide ; lecture toujours soumise à `moderation.review` et, pour une agence, `trust.agency_badge`, avec audit avant téléchargement. Les anciens BYTEA restent lisibles.
- Rétention : suppression de l'objet avant suppression de sa référence ; échec ou absence de stockage conserve la référence et la pièce dans le JSON de la demande pour reprise. Script manuel et purge planifiée reçoivent le même adaptateur. Aucun traitement de purge exécuté.
- Fichiers modifiés : `server/services/advertiser-applications.js`, `server/services/index.js`, `server/lib/file-storage.js`, `server/lib/retention.js`, `server/index.js`, `scripts/retention.mjs`, tests dédiés.
- Aucun schéma/migration, aucune opération sur données historiques, aucune modification `main`, aucun Render/Supabase/Neon ni déploiement.
- CI du HEAD `1442af1c059597204cd33391bbe7cd80afb2b360` : run #52454072946, jobs encore en cours au dernier contrôle. Vérifier le résultat avant de considérer le lot prêt.


## Tâche active — fiabilisation de la simulation des fichiers orphelins (29/12/2026)
- Niveau A ; autorisation utilisateur : « continuez » après l'audit en lecture seule.
- Branche dédiée : `fix/orphan-files-reference-guards-2026-12-29`, basée sur `Nouvelle/Conception_de_sponsoring`.
- Périmètre : corriger les références manquantes dans `server/lib/orphan-files.js`, refuser de classifier/supprimer si le schéma de référence est incomplet, ajouter les tests de régression, ouvrir une PR.
- Exclusions : aucune suppression réelle, migration, opération sur Supabase/Neon/Render, déploiement, fusion ou modification de `main`.
- Prochaine étape : CI de la PR, revue du diff et correction des échecs éventuels. La simulation réelle reste bloquée tant que les tables de référence manquantes ne sont pas réconciliées.
