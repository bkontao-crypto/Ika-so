# TASK-041 — Lot 6 : journaux et données partagées

- Date : 10/12/2026.
- Référence fonctionnelle : TASK-035, §4.1, §5.1, §6, §7, §9 (Lot 6) et §10.
- Autorisation : formulation exacte du propriétaire : « Continuez le lot 6 ».
- Niveau : A — changements réversibles, sans migration ni modification de données.
- Branche : `feat/task-041-lot6-journaux-donnees-partagees-2026-12-10`.
- Statut actuel au 10/12/2026 : CODE FUSIONNÉ — PR #225 fusionnée le 10/12/2026 à 08:57:50 UTC ; commit `01cbb8a7d2db4f9e1e931989d3d38756ef35f2c5` ; CI post-fusion réussie (runs #4825/#4826). Recette visuelle différée ; aucun déploiement.

## Objectifs et invariants

1. Présenter Activité et Audit comme une seule destination canonique dans le menu et la palette.
2. Conserver `#/audit` comme alias historique avec son preset d'audit, et préserver `#/activity`.
3. Garder le journal de connexions distinct de l'audit des actions.
4. Réduire les lectures répétées de disponibilité des sources en mutualisant les appels concurrents et en conservant un cache court de métadonnées de schéma.
5. Borner le cache UI du catalogue de sources à 60 secondes et partager les appels simultanés.
6. Interdire la mise en cache HTTP des lectures privées de journaux et des réglages du journal de sécurité.
7. Ne créer aucun cache partagé de données personnelles, de pièces privées ou d'événements propres à un compte. Les données métier restent lues selon les permissions de chaque requête.

## Modifications préparées

- `public/js/owner/main.js` : libellé canonique « Activité & audit », retrait du doublon de menu Audit, alias `audit` rattaché au module `activity`, titre cohérent sur l'alias.
- `public/js/owner/v-activity.js` : cache de métadonnées du catalogue limité à 60 secondes, déduplication des lectures concurrentes et reprise après erreur.
- `public/js/owner/ui.js` et `read-coordinator.js` : couche commune de coalescence des GET simultanés dans Owner Center, explicitement scindée par identifiant de compte et modules/rôle effectifs ; aucun résultat n'est conservé après résolution ; toute requête non-GET ou renouvellement de session invalide les lectures partageables ; les réponses en attente devenues obsolètes sont rejetées et ne sont pas livrées à l'interface.
- `test/owner-read-coordinator.test.js` : tests du partage des GET, de l'absence de cache persistant, de l'invalidation après écriture/renouvellement de session, de l'isolation entre comptes et délégations, et de la reprise après erreur.
- `server/services/owner-center.js` : déduplication des contrôles concurrents `to_regclass` ; le cache de disponibilité est renouvelé après 60 secondes et une erreur libère l'appel en attente pour permettre une nouvelle tentative.
- `server/routes/index.js` : `Cache-Control: private, no-store` sur les lectures catalogue, résumé, traçage et journal de connexions ; les autres endpoints de journal disposaient déjà d'un `no-store`.
- `test/owner-center.test.js` : tests de concurrence du cache de disponibilité, reprise après erreur et invalidation immédiate du cache de sécurité.
- `test/owner-activity-navigation.test.js` : vérifie l'entrée canonique, la conservation des alias et les en-têtes privés/no-store.

## Exclusions

Aucun SQL, migration, schéma, donnée, secret, dépendance, workflow, Dockerfile, Render, Neon, fournisseur réel, production, fusion, déploiement ou rollback. Aucune mise en cache des flux d'événements, traces de comptes, données personnelles ou justificatifs. Le journal des connexions reste distinct du journal d'audit.

## Vérifications

- Tests et CI post-fusion vérifiés : runs #4825/#4826 réussis.
- Recette visuelle navigateur/Android/desktop non exécutée.
- Aucune vérification Render/Neon/production revendiquée.

## Sortie attendue

- CI verte sur le HEAD final, tests complets sans régression.
- Revue du diff et des permissions.
- PR #225 fusionnée ; aucun déploiement.
- Mise à jour du suivi avec les résultats réels de CI.


## Addendum de réconciliation — 10/12/2026

- PR #225 fusionnée dans `main` le 10/12/2026 à 08:57:50 UTC ; commit `01cbb8a7d2db4f9e1e931989d3d38756ef35f2c5`.
- CI post-fusion push : runs #4825 et #4826 réussis. Le Lot 6 est intégré.
- Les garanties de séparation des journaux et d'isolation des lectures restent celles décrites dans la fiche ; aucune donnée personnelle ou pièce privée n'est mise en cache.
- Recette visuelle et vérification des espaces authentifiés non réalisées ; reportées à la demande du propriétaire. Aucun déploiement ou contrôle de production n'est revendiqué.
