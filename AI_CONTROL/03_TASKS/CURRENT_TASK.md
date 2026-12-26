# Tâche courante — Finalisation fonctionnelle du sponsoring IKA SÔ (26/12/2026)

- Branche de travail : `Nouvelle/Conception_de_sponsoring`, issue du dernier `main` connu (`a7f0071f25d158c9029af16d9893209f1c7e7085`). Les corrections restent sur cette branche ; ne pas modifier `main`.
- Le propriétaire a confirmé le 26/12/2026 que la recette WhatsApp est terminée et vérifiée. Les anciennes mentions « aperçu réel à vérifier » ci-dessous sont historiques et ne bloquent plus la tâche.
- Q41 : la décision validée est la prolongation **manuelle uniquement après échéance**, conformément à `TASK-053_PROLONGATION_MANUELLE_PUBLICITE.md`. Le cahier de travail qui indique encore « en attente » doit être réconcilié.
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
  - sélection des professionnels boostés limitée aux profils actifs, certifiés et disposant d'une mise à la une encore active ; le mécanisme existant est réutilisé, sans inventer une formule partenaire ni un paiement distinct.
- Migrations : 147 (événements de clic/contact/message) et 148 (cause de pause CAMPAIGN_REVIEW et événements de reprise) avec leurs rollbacks sont préparées après vérification des migrations 146, 147 et de leurs retours arrière. Les migrations 147 et 148 ne sont pas exécutées ; l'état appliqué sur la nouvelle Supabase n'est pas accessible/vérifié. Aucune base n'a été modifiée.
- CI : run #6605 (1 337 tests, Docker et Service Worker) validait l'étape précédente. La nouvelle suite inclut les tests d'attribution des messages et de reprise automatique après modération ; CI du dernier commit documentaire `3dddf9848c55450fcfb31525e36800ed8eaf2c99` en attente ; ne pas annoncer la validation finale avant son résultat.
- Prochaines corrections : définir avec le propriétaire si un budget prévisionnel et un solde restant doivent être ajoutés au modèle de campagnes ; intégrer vidéo/carrousel avec stockage adapté ; terminer l'audit des plafonds tarifaires, suspensions, remboursements et notifications ; recette visuelle desktop/mobile et préproduction.
- Limites connues : les routes dédiées Acheter/Louer/Terrains n'existent pas encore (la page /annonces porte actuellement ces filtres) ; aucune formule partenaire boostée distincte n'est créée : l'affichage réutilise la mise à la une payante existante et exige une certification ; les rapports affichent les montants payés, remboursés et nets, mais pas de budget prévisionnel/solde restant ni de dépenses opérationnelles ; la recette visuelle réelle desktop/mobile n'est pas réalisée.
- PR #370, qui ciblait `main` trop tôt, a été fermée sans fusion afin de respecter la procédure de validation ; aucune PR de promotion n'est ouverte.
- Aucun déploiement, aucune fusion, aucune opération Render/Neon/Supabase et aucun paiement réel n'ont été effectués.

---

# Tâche courante — Aperçu WhatsApp des annonces partagées (25/12/2026)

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
