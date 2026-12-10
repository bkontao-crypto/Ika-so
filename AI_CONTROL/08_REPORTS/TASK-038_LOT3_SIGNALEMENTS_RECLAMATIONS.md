# Rapport d'exécution — TASK-038 / Lot 3 : signalements et réclamations

- Date : 09/12/2026.
- Base : `main` `f25b01d65a60e5d70f3917f6bc36f4155de09d47` (PR #221 / Lot 2 fusionnée).
- Branche : `feat/task-038-lot3-signalements-reclamations-2026-12-09`.
- Autorisation : « Continuez avec Lot 3 » ; niveau A.
- État : code et tests validés par CI ; PR #222 ouverte en brouillon ; CI push #48431772811 et CI PR #48431898986 réussies sur le HEAD code/test `e7e20286926428979afa6adb522e67240fba5631`.

## 1. Travaux effectués

### File unique `#/complaints`
- Regroupe les dossiers d'annonces/réclamations et les signalements de personnes, commentaires et avis.
- Ajoute les filtres de catégorie : Tout, Annonces, Personnes, Commentaires, Avis.
- Ajoute le filtre de statut des dossiers d'annonces : tous, ouverts, en cours.
- Conserve le tiroir de réclamation avec affectation, notes internes/visibles, résolution et clôture.
- Ajoute les actions de classement sans suite, masquage et ouverture du compte selon le type de signalement.

### Suppression des doublons
- `#/listings` ne traite plus les signalements dans un panneau parallèle ; il conserve le compteur et un lien vers la file unique.
- `#/trust` ne présente plus les signalements de commentaires, personnes et avis ; il conserve les justificatifs, l'historique de vérification, les alertes de confiance, les badges et la liste noire.
- `GET /staff/trust` ne charge plus les listes de signalements.
- Le libellé « Alertes de confiance » distingue ces événements des alertes programmées.

### API, permissions et confidentialité
- `GET /staff/owner/complaints` agrège les sources par leurs services métier existants et renvoie `Cache-Control: no-store`.
- Le résumé de dossiers utilise `moderation.review`, et non la permission analytique `analytics.read`.
- Le détail d'une réclamation est également `no-store`.
- La file Owner exige le module `complaints`.
- Les actions de signalement préservent le chemin MODERATOR via `moderation` et autorisent l'ADMIN délégué au module `complaints` ; la permission de service `moderation.review` reste obligatoire.
- La clôture d'une alerte de confiance passe par `requireTrustAccess`.
- Les actions continuent d'appeler les services propriétaires et leurs audits ; aucune fusion de tables ni écriture générique.

## 2. Fichiers modifiés

- `public/js/owner/v-modules.js`
- `server/routes/index.js`
- `server/services/stats.js`
- `test/p0-security-http.test.js`
- `test/complaints-unified-ui.test.js` (nouveau)
- Documentation TASK-037, TASK-038, backlog, approbations et relais.

## 3. Vérifications

- Tests HTTP ajoutés pour refuser l'accès à la file Owner sans délégation `complaints`.
- Tests HTTP ajoutés pour vérifier les actions des ADMIN délégués et préserver les actions MODERATOR via `moderation`.
- Tests de séparation : la route Confiance ne charge plus les signalements.
- Tests statiques UI/API ajoutés pour les quatre catégories, les filtres, les routes et l'absence de doublons.
- Premier CI : 1 067/1 068 tests réussis ; échec unique car la matrice statique des routes staff attendait 119 gardes explicites alors que les nouvelles routes en ajoutaient 2. La matrice a été mise à jour pour inclure `requireComplaintsActionAccess` (121 gardes explicites, 103 contrôles délégués aux services).
- CI push #48431772811 : réussie ; npm ci, stamp-sw:check, npm test ; **1 068 tests réussis, 0 échec, 0 ignoré**.
- CI PR #48431898986 : réussie sur le même HEAD code/test ; **1 068 tests réussis, 0 échec, 0 ignoré**.
- Les commits après le HEAD testé sont uniquement des mises à jour des fiches et rapports AI_CONTROL.
- Navigateur, Android, responsive et production : non testés.

## 4. Exclusions respectées

Aucun SQL, migration, changement de schéma, modification de données, secret, dépendance, workflow, Dockerfile, Render, Neon ou production modifié. Aucun déploiement ni rollback. La fusion reste réservée au propriétaire.

## 5. Points à terminer

- La CI push et la CI PR sont réussies sur le HEAD code/test ; les commits suivants sont documentaires.
- La recette visuelle navigateur/mobile/Android et desktop reste à exécuter ; aucun résultat visuel n'est revendiqué.
- La recette visuelle navigateur/mobile/Android reste une vérification séparée.
