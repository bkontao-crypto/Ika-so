# TASK-019 — Nouvelle interface de connexion / inscription

Statut : ÉTAPE 2 EN COURS — première implémentation serveur sur `feat/task-019-auth-username-server` (PR brouillon à créer pour lancer la CI). Migration 114 déjà fusionnée dans `main` : e-mail nullable + `username` unique.
Maquette source : `ika_so_connexion_inscription.html` (fournie par le propriétaire le 02/12/2026, correctifs XSS/données fictives/thème et helpers manquants appliqués côté maquette).

## Autorisation (propriétaire, 02/12/2026)
- Périmètre option C : habillage + connexion par @identifiant, téléphone ou e-mail (migration, niveau C) + code SMS à l'inscription.
- E-mail facultatif à l'inscription, comme la maquette (choix explicite malgré le risque).
- Fournisseur SMS : fourni plus tard par le propriétaire. Aucun secret dans Git. Aucune fusion dans `main`, aucun déploiement, aucune migration en production sans autorisation distincte.

## Constats vérifiés dans le dépôt (branche `main`, après PR #107)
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
| Inscription | `accounts.js` `register` | e-mail obligatoire avant TASK-019 | modifié sur la branche : `username` accepté ; exigé lorsque l'e-mail est absent. Compatibilité conservée pour les anciens clients qui inscrivent encore par e-mail seul ; le nouvel écran demandera l'identifiant. Numéro toujours géré par le parcours de vérification distinct |
| Connexion | `accounts.js` `login` | recherche par e-mail seulement | modifié sur la branche : @identifiant, e-mail, numéro déjà vérifié par SMS ; réponse générique |
| Mot de passe oublié | `accounts.js` `requestPasswordReset` | exige un e-mail valide | étendre au SMS (numéro vérifié par SMS) |
| Google | `accounts.js` `loginWithGoogle`, `linkGoogle` | compare les e-mails | inchangé (Google fournit un e-mail), à tester |
| MFA par e-mail | `services/mfa.js` | refuse déjà « aucune adresse e-mail » avec message explicite | aucun changement nécessaire : destination() protège déjà le cas NULL |
| Notifications | `lib/notifier.js` | risque d'appel fournisseur avec `to: null` | garde `u.email` ajoutée sur la branche |
| Bulletin | `services/stats.js` | abonnés sans adresse potentiellement sélectionnés | filtre `email is not null` ajouté sur la branche |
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


## Décisions complémentaires du propriétaire (02/12/2026)
- Types de comptes V1 : liste fixe, non administrable par le Superadmin : Client (CLIENT), Propriétaire (OWNER), Agence (AGENCY). Cette liste ne modifie ni les rôles de sécurité ni les permissions.
- Pays autorisé à l'inscription V1 : Mali uniquement, indicatif +223. Aucun sélecteur international ni autre indicatif ne doit être proposé. Toute extension future dépendra d'un audit de normalisation, d'unicité, de couverture SMS/OTP et de récupération de compte.
- La validation du numéro reste côté serveur via les routes OTP existantes ; le contrôle navigateur n'est qu'une aide et ne remplace jamais le contrôle serveur.
- PR #118 reste en brouillon. Aucun merge, déploiement, migration de production, changement Render/Neon ou activation commerciale.

## État de reprise au 02/12/2026
- Décisions fixe/Mali intégrées au parcours de la branche : le formulaire expose les trois options fixes et n'accepte qu'un numéro malien (8 chiffres ou 11 chiffres commençant par 223).
- Correction confidentialité : si aucun choix facultatif valide n'existe, l'inscription conserve uniquement le consentement essentiel ; elle ne valide pas automatiquement les catégories facultatives.
- Le contrôle CI du commit précédent a échoué uniquement à stamp-sw:check car l'empreinte du Service Worker n'avait pas été actualisée ; npm test a été ignoré. L'empreinte a été actualisée sur la branche au commit 641fcf67e19ebc21b73dac34b3e7d3a454012001. La CI de ce commit reste à confirmer.
- Tests applicatifs complets, contrôle navigateur (mobile/ordinateur, clair/sombre), test SMS réel et compatibilité complète des anciens comptes : non encore validés.


## Extension validée par le propriétaire — 03/12/2026 : type de compte et rôle métier séparés

### Décision
Le propriétaire valide l'organisation recommandée :
- Type de compte : `INDIVIDUAL` (Particulier) ou `PROFESSIONAL` (Professionnel).
- Rôle métier déclaré pour un particulier : `BUYER` (Acheteur), `TENANT` (Locataire), `OWNER` (Propriétaire).
- Rôle métier déclaré pour un professionnel : `AGENCY` (Agence immobilière), `AGENT` (Agent immobilier), `BROKER` (Démarcheur mandaté).
- Les rôles de sécurité `USER`, `MODERATOR`, `ADMIN`, `SUPERADMIN` restent indépendants et inchangés.

### Règle de séparation et sécurité
- `ika_profiles.account_kind` et `ika_profiles.marketplace_role` enregistrent le type et le rôle déclarés à l'inscription.
- Le champ existant `ika_profiles.account_type` (CLIENT/OWNER/AGENCY) conserve son sens historique de catégorie d'accès commercial validée ; il n'est pas réutilisé pour Particulier/Professionnel.
- La déclaration du type ou du rôle ne donne aucun droit de publication, statut annonceur, abonnement, permission ou rôle staff. L'approbation existante « Devenir annonceur » demeure obligatoire.
- Les rôles Acheteur et Locataire ne déclenchent pas de demande annonceur. Propriétaire, Agent et Démarcheur suivent le parcours de demande individuelle existant ; Agence suit le parcours agence existant. Les types de demande actuels (PARTICULIER/AGENCE) ne sont pas élargis dans cette étape.

### Implémentation sur la branche de la PR #138
- Migration additive 119 : colonnes et contraintes de cohérence ; reprise prudente depuis `account_type` (AGENCY -> PROFESSIONAL/AGENCY, OWNER -> INDIVIDUAL/OWNER, sinon INDIVIDUAL/BUYER).
- Retour arrière documenté dans `scripts/rollback/119_account_kind_marketplace_role_down.sql` ; la migration ne doit pas être exécutée en production dans cette PR.
- Inscription : deux sélecteurs distincts, envoi au serveur, validation de cohérence côté serveur et persistance sur le profil ; `/me` expose les deux champs.
- Tests ajoutés : combinaisons de rôles, incompatibilités, persistance PostgreSQL, absence d'octroi de statut commercial ou de rôle staff, parcours OTP.

### Limites et recette
- Les parcours réels SMS, navigateur/Android, comptes historiques en production et déploiement restent à recetter séparément.
- Aucun changement de permissions, aucun paiement, aucun SMS réel, aucune modification Neon/Render, aucune migration réelle, aucun déploiement et aucune fusion dans cette étape.
- Statut technique à actualiser après lecture du CI du HEAD final.


## Résultats de validation — CI du 03/12/2026
- HEAD testé : `9790cec379bb6934726ef8cf621237e715a8fe14` ; workflow GitHub Actions `47081659234`, job `144166897189` : succès.
- `npm ci` : réussi, 0 vulnérabilité signalée par npm.
- `npm run stamp-sw:check` : réussi ; empreinte `ika-so-23e1d85871` à jour.
- `npm test` : 863 tests réussis, 0 échec, 0 ignoré ; durée rapportée 98,18 s.
- Les tests incluent les nouvelles vérifications des six rôles, de la persistance PostgreSQL, de la cohérence type/rôle, du maintien de `account_type=CLIENT` avant approbation et du maintien de `staff_role=USER`.
- Non exécutés : recette visuelle navigateur/Android, SMS réel, test de migration sur une base de production. Aucune migration réelle, aucun déploiement ni opération Neon/Render.


### Dépendance de séquencement des migrations — vérifiée le 03/12/2026
- Une autre PR ouverte (#134, branche `fix/p0-security-2026-12-02`) porte la migration 117 (`migrations/117_security_p0_lock_financial_permissions.sql`) et son rollback.
- La présente PR #138 porte les migrations 118 et 119. La migration 117 est indépendante du schéma de compte, mais l'ordre de livraison doit rester 117, puis 118, puis 119.
- Avant toute fusion de #138, vérifier que #134 a été intégrée ou résoudre explicitement l'ordre des migrations et rebaser #138 sur le `main` à jour. Aucune fusion ni exécution de migration n'est faite par cette tâche.
