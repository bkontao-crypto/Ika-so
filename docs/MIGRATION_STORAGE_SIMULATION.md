# Migration Storage : simulation et points ouverts (29/12/2026)

## Simulation (lecture seule)
`DATABASE_URL=… node scripts/storage-simulation.mjs` — ajouter `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` pour inventorier les buckets.
La commande n'écrit ni en base ni dans Storage. Le transfert réel n'est pas développé : il attend la lecture de ce rapport et une autorisation explicite.

États : PRÊT, À CONFIRMER (usages dans plusieurs buckets), SANS RÉFÉRENCE, INDÉTERMINÉ (table absente), BLOQUÉ (taille ou contenu incohérent).

## Fait dans ce lot
- Photos de visite envoyées dans `private-documents`, anciennes photos toujours lisibles.
- `ika_inspection_photos` ajoutée au garde-fou du nettoyage.

## Points ouverts (décision du propriétaire)
- Messages vocaux (`ika_message_voices`) : toujours en base. Le navigateur produit du webm, mp4 ou ogg ; il faut une migration SQL et l'ajout des types webm/mp4 (adaptateur, et bucket `message-attachments` si ses types sont restreints).
- `ika_proofs.file_data` / `legacy_file_data` : d'anciens justificatifs en texte peuvent subsister ; à compter en base.
