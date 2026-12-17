# Relais IKA SÔ — 17/12/2026 — CORR-PARTNER-LOGO-001

- PR #326 (double rendu de l'en-tête) fusionnée par le propriétaire au commit `daaab5ec29a5b1d8ff305a1422be6b894cd35cea`.
- PR #266 reste ouverte vers `main`, hors de cette correction.
- Nouveau défaut signalé : le logo d'une carte partenaire ne s'affiche pas.
- Diagnostic confirmé dans le code : `ika_partners.logo_url` référence `/api/media/:uuid`, mais `readPublicImage()` n'autorisait pas cette relation.
- Branche dédiée : `fix/partner-logo-public-media-access-2026-12-17`.
- Correction : logos de partenaires `ACTIVE` lisibles publiquement ; logos `HIDDEN` non publics, mais accessibles au personnel ; test ciblé ajouté.
- Fichiers : `server/lib/file-storage.js`, `test/partner-logo-media.test.js`, suivis CURRENT_TASK/LIVE et registre APPROVALS.
- Tests locaux non exécutés. Prochaine étape : vérifier le diff, ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`, contrôler CI sur le HEAD final.
- Aucun changement de `main`, aucune migration, aucune opération Render/Neon/production ni déploiement. Recette visuelle à effectuer après déploiement manuel par le propriétaire.

