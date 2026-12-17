# Tâche courante — CORR-PARTNER-LOGO-001 : accès aux logos partenaires

- Date : 17/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de départ `daaab5ec29a5b1d8ff305a1422be6b894cd35cea`.
- PR #266 reste ouverte vers `main` ; elle n'est pas modifiée.
- Autorisation explicite : « je vous autorise ». Niveau A ; fusion réservée au propriétaire.
- Branche dédiée : `fix/partner-logo-public-media-access-2026-12-17`.
- Cause : les logos importés sont référencés par `ika_partners.logo_url`, mais absents des conditions de lecture de `readPublicImage()`.
- Correction : logos `ACTIVE` publics ; logos `HIDDEN` privés pour les visiteurs et lisibles par le personnel ; cache public uniquement pour les logos actifs.
- Fichiers : `server/lib/file-storage.js`, `test/partner-logo-media.test.js`, suivis et registre d'autorisation.
- PR #327 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/327.
- HEAD PR : `afe6dcaa58b440ba861cd98141666f34545deaec`. CI push run `50136073609` en file d'attente ; aucune conclusion disponible.
- Tests locaux non exécutés. Recette visuelle à réaliser après fusion et déploiement manuel par le propriétaire ; aucun logo réel ni donnée de production consulté/modifié.
- Exclusions : aucune migration, permission métier, dépendance, donnée, Render/Neon/production, déploiement, fusion par l'agent ou modification de `main`.

