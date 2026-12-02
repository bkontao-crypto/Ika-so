# TASK-019 — Nouvelle interface de connexion / inscription

Statut : ÉTAPE 1 EN COURS (audit des usages de `email` : première passe faite, migration non écrite). Branche : `feature/login-interface` (depuis `main` au commit `0db0b9b`). PR en brouillon à ouvrir au premier commit de code.
Maquette source : `ika_so_connexion_inscription.html` (fournie par le propriétaire le 02/12/2026, correctifs XSS/données fictives/thème et helpers manquants appliqués côté maquette).

## Autorisation (propriétaire, 02/12/2026)
- Périmètre option C : habillage + connexion par @identifiant, téléphone ou e-mail (migration, niveau C) + code SMS à l'inscription.
- E-mail facultatif à l'inscription, comme la maquette (choix explicite malgré le risque).
- Fournisseur SMS : fourni plus tard par le propriétaire. Aucun secret dans Git. Aucune fusion dans `main`, aucun déploiement, aucune migration en production sans autorisation distincte.

## Constats vérifiés dans le dépôt (commit `0db0b9b`)
- Connexion actuelle : `public/js/pages/login.js`, e-mail + mot de passe, appels `/auth/login` et `/auth/register` (`server/routes/index.js`, logique `server/services/accounts.js`). Consentement, MFA (`/mfa/pending`), parrainage, Google sont déjà gérés : à conserver.
- Freins existants : 10 essais / 10 min par IP, 5 échecs / 15 min par e-mail sur `/auth/login`. Le frein par identifiant devra couvrir @identifiant et téléphone.
- SMS déjà branché : `server/lib/sms.js`, `smsConfigured(config)` (Twilio ou Infobip via `SMS_PROVIDER`), OTP existant `requestOtp` / `verifyOtp` (6 chiffres, 10 min, essais limités, un numéro vérifié = un compte, liste noire). Sans fournisseur : mode démonstration, refusé en production sauf `allowDemoOtp`. Choisir le fournisseur = variables d'environnement seulement, aucun code.
- Schéma : `ika_users.email text not null unique check (email = lower(email))` (migration 001). Le numéro vit sur `ika_profiles` (`phone`, `phone_verified_at`, `phone_channel`). Aucun champ @identifiant.
- Migration libre à revérifier dans `migrations/` et les PR ouvertes avant de la nommer (113 prise par TASK-016).

## Audit des usages de `email` — première passe (02/12/2026)
Méthode : recherche de code GitHub (résultats possiblement incomplets, à compléter par lecture ciblée avant la migration). Rendre `email` nullable est compatible avec `unique` (plusieurs NULL permis) et avec le `check` (NULL passe).

| Zone | Fichier | Impact si `email` est NULL | Action prévue |
|---|---|---|---|
| Session | `services/accounts.js` `sessionUser`, `me` | renvoie `email: null` | front à adapter |
| Inscription | `accounts.js` `register` | `on conflict (email)`, liste noire EMAIL, validation obligatoire | réécrire (e-mail facultatif, @identifiant, numéro) |
| Connexion | `accounts.js` `login` | recherche par e-mail seulement | résoudre @identifiant / numéro vérifié / e-mail |
| Mot de passe oublié | `accounts.js` `requestPasswordReset` | exige un e-mail valide | étendre au SMS (numéro vérifié par SMS) |
| Google | `accounts.js` `loginWithGoogle`, `linkGoogle` | compare les e-mails | inchangé (Google fournit un e-mail), à tester |
| MFA par e-mail | `services/mfa.js` | refuse déjà « aucune adresse e-mail » | rien |
| Notifications | `lib/notifier.js` | `u.email` lu si `email_enabled` | garde : pas d'envoi si NULL |
| Bulletin | `services/stats.js` | `select u.email` des abonnés | filtrer `email is not null` |
| Paiement | `services/payments.js` `startWithProvider` | passe `email` au fournisseur | vérifier si CinetPay/PayDunya l'exigent |
| Listes équipe | `user-center.js`, `star-badge.js`, `premium-requests.js`, `requests-hub.js`, `public/js/owner/v-mfa.js` | affichage vide | afficher « — » |
| Front compte | `public/js/pages/account.js` | `S.user.email` affiché | afficher @identifiant ou numéro |
| Hors de cette passe | Google OAuth routes, `referral.js`, `whatsapp*.js`, `owner-center.js`, exports, `bootstrapAdminEmail`, tests existants | non audités | à auditer avant la migration |

## Plan par étapes (une PR brouillon, commits successifs)
1. Audit complet ci-dessus, puis migration additive + retour arrière : `ika_users.email` nullable ; colonne `username` (unique insensible à la casse, 3 à 24 caractères) ; contrainte : au moins un identifiant parmi e-mail, @identifiant, numéro.
2. Serveur : `register` accepte @identifiant, numéro, e-mail facultatif ; `login` accepte @identifiant, numéro vérifié ou e-mail ; freins par identifiant ; réponse identique si compte inconnu. Connexion par numéro réservée aux numéros VÉRIFIÉS (sinon prise de compte possible). Disponibilité de l'@identifiant : route de lecture limitée en débit. Mot de passe oublié : par SMS si pas d'e-mail et numéro vérifié par SMS.
3. Front : refonte de `login.js` (+ CSS du dépôt, pas de Tailwind CDN), étape de vérification du numéro après inscription via l'OTP existant, thème selon préférence système, langues FR/BM/EN, accessibilité clavier. Conserver consentement, MFA, parrainage, Google, `next`.
4. Tests : unitaires (normalisation, unicité), PostgreSQL (migration aller/retour/rejeu, login par chaque identifiant, e-mail nul), HTTP (freins, réponses identiques), contrat front/API, `stamp-sw`.
5. Recette navigateur (clair, sombre, mobile) puis rapport honnête ; fusion seulement sur accord explicite.

## Risques à traiter avant le code
- Comptes existants : @identifiant vide ; ils continuent de se connecter par e-mail ; invitation à choisir un @identifiant à la prochaine connexion (à valider).
- Numéro saisi mais non vérifié : jamais utilisé pour se connecter ni pour récupérer le compte.
- Sans fournisseur SMS configuré, l'inscription ne doit pas bloquer : numéro enregistré « non vérifié », badge refusé (comportement actuel du mode démonstration à confirmer).
- Un compte sans e-mail ni numéro vérifié n'a aucun moyen de récupération : à signaler clairement à l'inscription.

## Preuves
Aucun test exécuté. Aucune migration écrite.
