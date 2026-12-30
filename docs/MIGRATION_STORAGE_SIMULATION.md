# Migration Storage : simulation et points ouverts (29/12/2026)

## Simulation (lecture seule)
`DATABASE_URL=… node scripts/storage-simulation.mjs` — ajouter `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` pour inventorier les buckets.
La commande n'écrit ni en base ni dans Storage. Le transfert réel (`scripts/storage-transfer.mjs`) est développé mais jamais exécuté : il attend la lecture de ce rapport et une autorisation explicite.

États : PRÊT, À CONFIRMER (usages dans plusieurs buckets), SANS RÉFÉRENCE, INDÉTERMINÉ (table absente), BLOQUÉ (taille ou contenu incohérent).

## Fait dans ce lot
- Photos de visite envoyées dans `private-documents`, anciennes photos toujours lisibles.
- `ika_inspection_photos` ajoutée au garde-fou du nettoyage.

## Lot suivant
- Migration 152 (appliquée automatiquement au démarrage du serveur : autorisation requise avant déploiement).
- Nouveaux messages vocaux dans `message-attachments`, avec repli en base si Storage refuse.
- Objets distants des lignes effacées : file `ika_storage_deletions`, vidée par `storage-transfer.mjs --purge`. La purge est manuelle : tant qu'elle n'est pas lancée, le fichier reste dans Storage.
- Transfert : le contenu en base est conservé ; retour arrière avec le manifeste.

## Compléments
- Anciens vocaux : `storage-transfer.mjs --voices` (simulation par défaut).
- Purge automatique : `STORAGE_PURGE_AUTO=true` (coupée par défaut), toutes les heures.
- Justificatifs : la migration 009 les a copiés dans `stored_files`, ils suivent le transfert des fichiers. `legacy_file_data` en est une ancienne copie, effacée par la conservation ; seuls les `file_data` non vides (formats non conformes) restent à examiner.

## Sauvegarde
La sauvegarde de la base ne contient pas les fichiers envoyés sur Storage. `node scripts/storage-backup.mjs <dossier>` les copie avec leurs empreintes ;
`--restore` contrôle, puis `--apply --confirm=RESTAURER` renvoie les seuls objets manquants. Le dossier contient des pièces privées : le chiffrer, hors de Git.

## Médias de campagne
Sauvegarde, restauration et purge les couvrent aussi (`server/lib/storage-all.js`). La suppression d'un compte ne supprime pas ses campagnes : leurs médias restent, comme les campagnes.
