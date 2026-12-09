# Relais — 09/12/2026 — CONTACT-PUBLIC-001 (Identité & contact vers le bloc de contact public)

- Demande du propriétaire (09/12/2026, captures) : le bloc « Une question ? » des pages publiques affichait des coordonnées figées (`+223 XX XX XX XX`, `contact@ikaso.ml`) sans lien avec Owner Center > Personnalisation du site > Identité & contact.
- Constat : l'API publique `GET /api/platform-settings` (clés `contact_email` et `contact_phone` de `ika_settings`, écrites par `PUT /api/staff/owner/settings`) existait déjà ; seul `public/js/components/contact-cta.js` ne l'utilisait pas.
- Fait (branche `fix/contact-cta-coordonnees-admin`, commit `83525fe`) : le bloc lit ces deux réglages ; une coordonnée vide n'est pas affichée (aucun faux numéro) ; un numéro malien à 8 chiffres est présenté par paires.
- Non modifié : la ligne « Bamako, Mali » reste fixe. Il n'existe aucun champ d'adresse dans l'administration ; en ajouter un demande des changements dans `server/services/stats.js` (`getSettings`, `saveSettings`, `publicPlatform`) et `public/js/owner/v-modules.js`. Décision du propriétaire attendue.
- Aucun serveur, migration, base, Render, Neon ou production touché. `public/js/components/contact-cta.js` n'est pas dans la liste `SHELL` de `public/sw.js` : pas d'empreinte à régénérer.
- Tests : AUCUN exécuté par l'agent (pas d'exécution possible depuis le chat). CI de la PR à relever avant fusion. Recette navigateur : modifier le téléphone et l'e-mail dans Identité & contact, enregistrer, recharger l'accueil.
- Limite préexistante, non traitée : `saveSettings` ignore les champs vides ; on ne peut pas effacer depuis l'écran un téléphone ou un e-mail déjà enregistré.
