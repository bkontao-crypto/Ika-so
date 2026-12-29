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

## Garde-fous
Aucun changement applicatif, aucune migration, aucune opération Neon/Render, aucune donnée de production et aucun paiement réel dans cette étape.
