# TASK-040 — Lot 5 : compte et sécurité

- Date : 10/12/2026.
- Référence source : rapport d'audit `AI_CONTROL/08_REPORTS/2026-12-06_AUDIT_CONSOLIDATION_IKA_SO.md`, constats A.8–A.10 et D.25–D.27 ; principes de parcours canonique de TASK-035. Le regroupement « Lot 5 — Compte et sécurité » est le lot d'exécution demandé ici, pas un numéro de lot explicitement détaillé dans le rapport d'audit.
- Autorisation exacte : « Continuez avec le lot 5 » ; niveau A.
- Base : `main`, commit `fc8928c070635fd213c702db865fdaadfccadbf7` (Lot 4 / PR #223 fusionnée).
- Branche : `feat/task-040-lot5-compte-securite-2026-12-10`.
- PR : https://github.com/bkontao-crypto/Ika-so/pull/224.
- Statut : PR #224 ouverte en brouillon ; première CI #48443214102 échouée sur l'empreinte SW, corrigée ; CI #48443579887 : contrôle SW réussi, suite npm test en cours. Aucune fusion ni aucun déploiement.

## 1. Objectif

Terminer le Lot 5 de TASK-035 en consolidant l'espace de compte autour de l'unique profil actif, en préservant les contrôles de sécurité et en supprimant les destinations cassées sans créer de nouvelle page parallèle.

## 2. Périmètre exécuté

1. **Profil canonique** : conserver `#/profil` servi par `mon-profil.js`. Le module historique `compte-unifie.js` reste non monté par le routeur ; il n'est ni réactivé ni supprimé.
2. **Consentement analytique** : le profil canonique conserve son contrôle unique. En mode intégré, `accountSettings` ne relit plus `/me/analytics-consent`, évitant une requête et une carte redondantes.
3. **Notifications et MFA personnelle** : conserver les préférences `/me/notify-prefs` et la carte MFA personnelle dans les paramètres du profil ; la vérification MFA à la connexion reste dans `/verification`. La politique MFA administrative reste distincte et inchangée.
4. **Compatibilité historique** : `#/profil-legacy` est redirigé vers `#/profil` avec conservation de la query string et remplacement de l'entrée d'historique ; aucune seconde page de compte n'est créée.
5. **Aide** : les liens d'assistance des centres Premium et standard pointent vers la page réelle `/guides`, confirmée par la route serveur existante.

## 3. Fichiers applicatifs et tests

- `public/js/pages/account.js`
- `public/js/pages/centre.js`
- `public/js/pages/centre-standard.js`
- `public/js/app.js`
- `test/task-040-account-security.test.js` (nouveau)

## 4. Invariants et exclusions

- Aucun changement de rôle, permission, garde serveur, endpoint métier, politique MFA, notification, consentement stocké ou donnée utilisateur.
- Aucun SQL, migration, schéma, donnée, secret, dépendance, workflow, Dockerfile, Render, Neon, fournisseur réel ou production.
- Aucun déploiement, aucune fusion, aucun rollback.
- Aucun fichier historique supprimé ; `compte-unifie.js` reste volontairement inactif.
- Aucune nouvelle page d'aide : la page `/guides` existante est réutilisée.

## 5. Critères d'acceptation

- [x] Un seul profil est monté par le routeur public.
- [x] Le consentement analytique n'est plus relu par les paramètres intégrés.
- [x] Notifications et MFA personnelle restent accessibles depuis les paramètres du profil.
- [x] La MFA à la connexion conserve son écran et son flux séparés.
- [x] L'ancienne URL de profil redirige vers le profil canonique sans entrée d'historique supplémentaire.
- [x] Les deux centres utilisent la page Guides réelle pour l'aide.
- [x] Le module de compte historique n'est pas monté.
- [ ] Suite npm test et CI complète réussies sur le HEAD final (runs #48443937050 et #48443945764 réussis sur le code ; revalidation du HEAD documentaire en cours).
- [ ] Revue finale du diff et recette visuelle navigateur/Android/desktop.

## 6. Limites de preuve

Les changements sont enregistrés sur la branche dédiée. Les tests automatisés ne sont pas encore exécutés dans cette session ; leur résultat sera confirmé par la CI de la PR. Aucune recette visuelle, vérification de production ou validation propriétaire du rendu n'est revendiquée.
