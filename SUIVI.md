# SUIVI — IKA SO (29/12/2026)

Portée : migration des fichiers vers Supabase Storage, puis audit des comptes (docs/AUDIT_COMPTES_2026-12-29.md). Les autres modules ne sont pas audités.

## 31/12/2026 — accès à la boîte « Alertes et invitations » (branche `fix/cloche-alertes-invitations`)
- Cause : plus de bouton visible vers `#/boite` depuis la refonte de la messagerie.
- Correction : cloche dans l'en-tête avec compteur (hors messages) ; menu : « Messages » et « Alertes et invitations » séparés ; cache SW retamponné.
- Tests (suite relancée avant envoi) : 1 422 lancés, 1 319 réussis, 103 ignorés, 0 échec.
- Branche poussée sur GitHub. Non fait : essai dans un navigateur, fusion, déploiement. Aucune migration.

## État
Développé et testé en local sur la branche `lot/storage-vocaux-purge-2026-12-29`. Non poussé, non passé en CI, non déployé, non vérifié en production.

## Réalisé
- Ajouté : photos de visite et messages vocaux sur Storage ; simulation, transfert réversible, purge des objets effacés, sauvegarde et restauration.
- Amélioré : garde-fous du nettoyage des fichiers orphelins.
- Fichiers principaux : `server/lib/storage-*.js`, `server/services/inspections.js`, `server/services/engagement.js`, `migrations/152_stockage_vocaux_et_purge.sql`, `scripts/storage-*.mjs`.

## Anomalies
- Corrigée : un fichier effacé en base restait dans Storage (purge manuelle ou optionnelle).
- Corrigée : la simulation et le transfert ne chargent plus qu'un contenu de fichier à la fois.
- Ouverte : la purge automatique est désactivée par défaut.

## Tests
Suite complète avec PostgreSQL local : voir le classeur de suivi, feuille « Tests ». Trois échecs liés à l'environnement (2 tests de hook Git, 1 test de restauration qui exige un mot de passe dans l'URL ; réussi quand il est fourni).

## Reste à faire / prochaine étape
Pousser, attendre la CI, vérifier la branche déployée par Render, sauvegarder, fusionner (migration 152), lancer la simulation sur la base réelle, puis décider du transfert.

## 2026-12-31 — Colonnes latérales vides
- Causes : colonne droite masquée sans partenaire boosté ; « .sidebar-ads » figure dans EasyList (masquage par les bloqueurs).
- Fait : message d’appel et page #/visibilite (branche feature/appel-visibilite, non poussée ni déployée).
- Reste : vérification visuelle en local, avec et sans bloqueur.
