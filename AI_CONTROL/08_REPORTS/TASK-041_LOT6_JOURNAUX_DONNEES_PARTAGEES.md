# Rapport d'exécution — TASK-041 / Lot 6 : journaux et données partagées

- Date : 10/12/2026.
- Base fonctionnelle : TASK-035, architecture des interfaces unifiées.
- Autorisation du propriétaire : « Continuez le lot 6 ».
- Branche : `feat/task-041-lot6-journaux-donnees-partagees-2026-12-10`.
- Statut : EN COURS — PR #225 ouverte en brouillon ; CI push #48506990788 : `npm ci` réussi, `npm run stamp-sw:check` réussi et `npm test` réussi : 1 081/1 081, 0 échec, 0 ignoré. CI PR du HEAD final #48507416406 en cours ; résultat à confirmer.

## Diagnostic confirmé

- `#/activity` et `#/audit` ouvraient déjà le même composant, avec un preset audit pour le second, mais les deux destinations étaient affichées séparément dans la navigation et la palette Ctrl+K.
- Le service `owner-center` conservait un cache de disponibilité des tables de 60 secondes, mais des appels simultanés pouvaient lancer plusieurs contrôles `to_regclass` avant le remplissage du cache.
- Le catalogue de sources côté interface était conservé sans limite de durée dans la mémoire du module.
- Les routes catalogue, résumé, traçage et état du journal de sécurité n'annonçaient pas toutes explicitement un cache privé interdit. Les flux et exports possédaient déjà des protections `no-store`.
- Le journal de connexions et l'audit des actions ont des finalités et des données distinctes ; ils restent séparés.

## Changements réalisés sur la branche

- Une seule entrée de navigation « Activité & audit » ; l'alias `#/audit` reste disponible et conserve le filtre d'audit.
- Mutualisation des appels concurrents de disponibilité des sources, avec cache de métadonnées court et reprise après erreur.
- Cache du catalogue UI borné à 60 secondes et appels simultanés dédupliqués.
- Couche commune Owner : coalescence des GET identiques en cours, isolée par compte et modules/rôle effectifs ; aucun résultat conservé après résolution ; toute écriture ou renouvellement de session invalide les lectures ; les réponses devenues obsolètes sont rejetées.
- En-têtes `Cache-Control: private, no-store` ajoutés aux routes de lecture privées ciblées.
- Tests ciblés ajoutés pour l'alias, les en-têtes, la mutualisation, la reprise après erreur, l'invalidation et l'isolation inter-comptes/rôles, et le rejet des réponses obsolètes.

## Fichiers modifiés

- `public/js/owner/main.js`
- `public/js/owner/v-activity.js`
- `public/js/owner/ui.js`
- `public/js/owner/read-coordinator.js`
- `test/owner-read-coordinator.test.js`
- `server/services/owner-center.js`
- `server/routes/index.js`
- `test/owner-center.test.js`
- `test/owner-activity-navigation.test.js`

## Sécurité et données

Aucun cache partagé de données personnelles ou d'événements métier n'a été ajouté. Les flux, traces et journaux restent recalculés et soumis aux permissions serveur à chaque requête. Aucun journal de connexion n'a été fusionné avec l'audit.

## Contrôles en attente

- CI GitHub Actions sur le HEAD final : à lire.
- Tests complets : à confirmer par CI.
- Recette visuelle navigateur, Android et ordinateur : non exécutée.
- Production, Render et Neon : non consultés ni modifiés.
- Fusion et déploiement : non autorisés.
