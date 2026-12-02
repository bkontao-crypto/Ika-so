# TASK-019 — Audit préalable de l’intégration de l’interface IKA SÔ

Date : 02/12/2026  
Branche de travail : `feat/task-019-ika-so-auth-interface`  
Base vérifiée : `main` — `504987fdfa6649e84ce3de1b87ee8f0b0ab099c0`

## Autorisation et limites

Le propriétaire a confirmé le 02/12/2026 l’intégration de la maquette `ika_so_connexion_inscription.html` dans l’application réelle.

- Reproduire l’interface visuelle et les parcours de la maquette.
- Brancher les formulaires sur les API réelles déjà présentes.
- Préserver les règles métier, le consentement, MFA, parrainage, Google OAuth et le paramètre de retour `next`.
- Ne pas importer les sessions, temporisations, OTP, utilisateurs, états vérifiés ou réponses Google simulés de la maquette.
- Aucun changement de règles métier, migration, secret SMS, fusion ou déploiement n’est autorisé par cette confirmation.

## État du dépôt au début de l’intégration

- PR #108 (connexion @identifiant) : fusionnée.
- PR #109 (récupération SMS) : fusionnée.
- PR #110 (retours à la ligne e-mail) : GitHub indique maintenant fusionnée le 02/12/2026, merge commit `504987fdfa6649e84ce3de1b87ee8f0b0ab099c0`.
- Page d’authentification : `public/js/pages/login.js`.
- Récupération : `public/js/pages/password-reset.js`.
- Routes principales : `server/routes/index.js`.
- Service comptes : `server/services/accounts.js`.
- Feuilles globales : `public/css/tokens.css`, `public/css/refonte.css`.
- Shell commun : `public/index.html` (header, footer, navigation mobile, zone `#app`).

## Contrats serveur confirmés

### Connexion
`POST /auth/login` accepte `identifier` ou `email`, plus `password`. Le service reconnaît @identifiant, e-mail et téléphone malien seulement si le téléphone est déjà vérifié par SMS.

### Inscription
`POST /auth/register` accepte `name`, `username`, `email` facultatif, `password`, `acceptTerms`, `dataConsent`. Le serveur crée la session et le profil. Il ne reçoit pas le téléphone dans cette route.

### Vérification téléphone
Après inscription, la session créée permet d’utiliser :
- `POST /me/otp` avec `{ phone, displayRole }` ;
- `POST /me/otp/verify` avec `{ code }`.

Le service refuse un numéro malien invalide, applique les limites de demandes et d’essais, vérifie les listes de blocage et l’unicité du numéro vérifié. Sans fournisseur SMS en production, la vérification ne doit pas être présentée comme réussie.

### Récupération
- `POST /auth/forgot` avec `{ identifier }` (e-mail ou téléphone déjà vérifié par SMS).
- `POST /auth/reset` avec `{ token, password }`.

La réponse de demande est volontairement uniforme pour ne pas révéler l’existence d’un compte.

### Fonctionnalités à conserver
- Consentement et conditions via `askDataConsent()` et `acceptAllIfNoChoice()`.
- Parrainage via `pendingReferral()` et `clearReferral()`.
- Connexion Google réelle via `/api/auth/google`, affichée uniquement si `/config/auth` l’autorise.
- MFA existante via `/mfa/pending` et redirection `/verification`.
- Navigation de retour via le paramètre `next`.

## Écarts à corriger dans l’interface actuelle

- Connexion actuelle demande encore une adresse e-mail seule : elle doit présenter le champ multi-identifiant.
- Inscription actuelle n’expose pas @identifiant, téléphone ni e-mail facultatif.
- La vérification téléphone n’est pas intégrée dans le parcours visuel d’inscription.
- La page actuelle utilise les cartes et boutons génériques du design system, au lieu de la présentation riche de la maquette.
- Le parcours de récupération est fonctionnel mais son habillage est distinct de la maquette.

## Traitement de la maquette

La maquette est une référence visuelle et de libellés, pas un code d’authentification à réutiliser tel quel. Les gestionnaires de simulation repérés comprennent notamment `submitLoginForm`, `submitRegisterForm`, `setTimeout`, `currentUserState`, les scénarios de téléphone vérifié/non vérifié, les scénarios de récupération et le faux gestionnaire Google. Ils ne doivent pas entrer dans le code de production.

La maquette charge Tailwind depuis un CDN. Le dépôt dispose déjà d’un design system local ; l’intégration doit utiliser une feuille CSS locale et ne pas ajouter de dépendance CDN.

## Plan d’intégration

1. Refaire `login.js` en conservant les contrats et garde-fous existants.
2. Ajouter une feuille CSS locale isolée pour l’écran d’authentification, responsive et compatible clair/sombre.
3. Adapter la récupération pour qu’elle partage le même habillage sans changer les routes.
4. Après inscription, proposer la saisie du numéro puis la demande et la validation du véritable OTP via les routes existantes. Afficher explicitement l’indisponibilité du SMS si le fournisseur n’est pas configuré.
5. Préserver l’accès aux comptes historiques par e-mail et les parcours Google/MFA/parrainage.
6. Ajouter/adapter les tests unitaires et de parcours, exécuter la CI.
7. Ouvrir une PR en brouillon. Aucune fusion ni aucun déploiement sans autorisation distincte.

## Première intégration réalisée dans la branche dédiée

- Réécriture de `public/js/pages/login.js` avec l’habillage de la maquette et les appels réels aux API.
- Ajout de `public/css/ika-auth.css`, chargé depuis `public/index.html` (styles locaux, sans CDN).
- Inscription avec @identifiant obligatoire, e-mail facultatif, téléphone malien, consentement, puis demande/validation OTP réelle.
- Connexion multi-identifiant, MFA et Google OAuth réel conservés.
- Écran de récupération et de nouveau mot de passe harmonisé avec le même thème visuel, sans changer les API `/auth/forgot` et `/auth/reset`.
- La demande OTP ne modifie pas le rôle/profil existant : seul le numéro est transmis à `/me/otp`.
- Les codes du mode DEMO ne sont montrés que si le serveur renvoie explicitement `demo: true`; ils ne sont jamais décrits comme une vérification SMS.
- PR brouillon #112 ouverte : https://github.com/bkontao-crypto/Ika-so/pull/112.

## Contrôles non encore réalisés

- Aucun parcours navigateur réel sur mobile ou ordinateur.
- Aucun SMS réel envoyé.
- Aucun contrôle visuel pixel par pixel sur navigateur.
- Aucun changement de code applicatif dans cette première étape d’audit.


## Décisions propriétaire du 02/12/2026
- Types de compte V1 : choix fixes Client / Propriétaire / Agence ; aucune administration dynamique du catalogue par le Superadmin.
- Pays d'inscription : Mali uniquement (+223). Le téléphone est validé par le serveur via OTP ; les autres pays ne sont pas activés.
- Le parcours d'inscription applique uniquement le consentement essentiel en l'absence de choix facultatif explicite.

## Vérification de livraison
- CI précédente : npm ci réussi ; stamp-sw:check échoué car l'empreinte était périmée ; npm test ignoré. Empreinte corrigée sur la branche (commit 641fcf67e19ebc21b73dac34b3e7d3a454012001). CI après correction à confirmer.
- Pas de recette navigateur, de SMS réel, de déploiement ni de migration de production réalisés.