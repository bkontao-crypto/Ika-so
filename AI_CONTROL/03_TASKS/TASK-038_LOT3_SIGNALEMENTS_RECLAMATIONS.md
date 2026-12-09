# TASK-038 — Lot 3 : signalements, réclamations et séparation Confiance/Alertes

- Date d'ouverture : 09/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Base : `main`, commit `f25b01d65a60e5d70f3917f6bc36f4155de09d47` (fusion du Lot 2 / PR #221).
- Branche : `feat/task-038-lot3-signalements-reclamations-2026-12-09`.
- Référence fonctionnelle : TASK-035, §4.5 et §4.6 ; Ordonnances consolidées v1 ; directive impériale.
- Autorisation : le propriétaire a explicitement demandé « Continuez avec Lot 3 » le 09/12/2026. Niveau A : code, tests, branche dédiée, PR et suivi CI ; aucune fusion ni production.
- Statut : CODE ET TESTS VALIDÉS PAR CI — PR #222 ouverte en brouillon ; CI push #48431772811 et CI PR #48431898986 réussies sur le HEAD code/test `e7e20286926428979afa6adb522e67240fba5631` (1 068/1 068). Les commits suivants ne modifient que les documents de suivi.
- Rapport : `AI_CONTROL/08_REPORTS/TASK-038_LOT3_SIGNALEMENTS_RECLAMATIONS.md`.

## 1. Objectif

Faire de `#/complaints` la file officielle et unique de traitement des réclamations d'annonces et des signalements de personnes, commentaires et avis, sans fusionner les sources de données ni les services métier.

## 2. Périmètre autorisé

- Centraliser dans `#/complaints` les quatre catégories : annonces/réclamations, personnes, commentaires et avis.
- Ajouter un filtre de catégorie et un filtre de statut pour les dossiers d'annonces (`OPEN`, `IN_PROGRESS`).
- Conserver le workflow de réclamation existant : affectation, notes internes, commentaires visibles au plaignant, résolution et clôture.
- Conserver les actions de classement sans suite, masquage et ouverture du compte selon la nature du signalement.
- Retirer l'affichage et les actions en double des signalements dans `#/listings` et `#/trust`. Les écrans spécialisés peuvent garder un compteur et un lien vers la file unique.
- Garder `#/trust` pour les justificatifs, l'historique des vérifications, les badges, la liste noire et les alertes de confiance.
- Distinguer explicitement les alertes de confiance des alertes programmées.
- Protéger les lectures privées de la file et des dossiers par `Cache-Control: no-store`.
- Aligner les gardes serveur sur le module Owner `complaints` pour la file et sur le périmètre Trust pour les alertes de confiance.
- Préserver les droits des MODERATOR sur les actions de signalement via le module `moderation`, et ceux des ADMIN via la délégation `complaints`, sans ouvrir la file Owner aux comptes non habilités.
- Ajouter les tests HTTP de permissions et les tests statiques de non-duplication/navigation.

## 3. Contrats métier à préserver

- Les services propriétaires restent `stats`, `engagement`, `trust`, `reviews` et `moderation`.
- Les tables restent distinctes : `ika_reports`, `ika_user_reports`, `ika_comment_reports`, `ika_review_reports`, `ika_complaint_comments` et les tables métier associées.
- Les actions continuent d'appeler leurs endpoints et services dédiés ; aucun endpoint générique d'écriture n'est créé.
- Les services conservent leurs validations, permissions `moderation.review`, journaux d'audit et règles de décision.
- Les alertes de confiance restent séparées des alertes programmées des utilisateurs.
- Le contenu des extraits de conversation privés n'est pas exposé dans la file agrégée.

## 4. Fichiers concernés (liste réelle à confirmer par le diff)

- `public/js/owner/v-modules.js`
- `server/routes/index.js`
- `server/services/stats.js`
- `test/p0-security-http.test.js`
- `test/complaints-unified-ui.test.js` (nouveau)
- Fiches de suivi et rapport AI_CONTROL.

## 5. Critères de sortie

- [x] La file unique charge les quatre catégories.
- [x] Les filtres par catégorie et statut sont présents.
- [x] Le workflow d'affectation/commentaire/résolution/clôture reste disponible.
- [x] Les signalements ne sont plus affichés en double dans Annonces et Confiance.
- [x] Confiance conserve les justificatifs, alertes de confiance, badges et liste noire.
- [x] Les routes de lecture/actions vérifient le module et la permission métier appropriés.
- [x] Les MODERATOR conservent leurs actions via `moderation` ; les ADMIN utilisent la délégation `complaints`.
- [x] Les lectures privées de la file et des dossiers sont non mises en cache.
- [x] Tests HTTP de permissions et tests statiques ciblés ajoutés.
- [x] CI push #48431772811 et CI PR #48431898986 réussies sur le HEAD code/test `e7e20286926428979afa6adb522e67240fba5631` : 1 068 tests réussis, 0 échec, 0 ignoré.
- [ ] Revue visuelle navigateur, mobile/Android et desktop.
- [ ] Revue visuelle navigateur, mobile/Android et desktop.

## 6. Exclusions

- Lots 4 à 7 de TASK-035.
- Toute modification des règles métier de sanction, de vérification ou de décision.
- SQL, migration, schéma, données ou fusion de tables.
- Dépendances, secrets, workflow GitHub, Dockerfile ou fichiers d'environnement.
- Render, Neon, fournisseur réel, production, déploiement et rollback.
- Fusion de la PR par l'agent.

## 7. Protocole de livraison

Branche dédiée issue de `main`. PR #222 ouverte en brouillon : https://github.com/bkontao-crypto/Ika-so/pull/222. CI push et PR réussies sur le HEAD code/test ; les commits suivants sont documentaires. La revue visuelle navigateur/Android/desktop reste à faire. Niveau A : le propriétaire conserve la fusion. Aucun test navigateur/production n'est revendiqué sans exécution réelle.
