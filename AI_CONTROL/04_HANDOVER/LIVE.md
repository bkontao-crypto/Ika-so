# Relais IKA SÔ — 17/12/2026 — CORR-PARTNER-LOGO-001

- PR #326 fusionnée au commit `daaab5ec29a5b1d8ff305a1422be6b894cd35cea`.
- PR #266 reste ouverte vers `main`, hors de cette correction.
- Défaut signalé : logo partenaire absent. Cause confirmée : `readPublicImage()` ne reconnaissait pas `ika_partners.logo_url`.
- Branche dédiée : `fix/partner-logo-public-media-access-2026-12-17`.
- Correction : logos actifs publics ; logos masqués privés aux visiteurs, accessibles au personnel ; cache public seulement pour actifs.
- Test ciblé ajouté : `test/partner-logo-media.test.js`.
- PR #327 en brouillon vers la branche d'intégration : https://github.com/bkontao-crypto/Ika-so/pull/327.
- HEAD : `afe6dcaa58b440ba861cd98141666f34545deaec` ; CI push run `50136073609` en file d'attente au dernier relevé.
- Prochaine action : suivre les trois jobs CI, corriger si nécessaire, puis attendre la revue/fusion du propriétaire.
- Tests locaux non exécutés ; recette visuelle après déploiement manuel. Aucun changement de `main`, migration, données ou environnement de production.

