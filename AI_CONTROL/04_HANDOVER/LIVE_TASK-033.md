# Relais — 06/12/2026 — TASK-033 centre des activations (feuille de route)

- TASK-032 : inchangée, PR #198 toujours en brouillon ; ce travail ne la touche pas.
- TASK-033 : application de la feuille de route « Centralisation et activation intelligente des modules »,
  branches créées depuis `main` `42a5b24`.
- Nouveaux fichiers : `server/lib/capabilities.js` (registre canonique, 15 capacités, 6 familles),
  `server/lib/activation-checks.js` (contrôles réels, sans secret), `docs/activations/FICHES_INSTRUCTION_MODULES.md`.
- Fichiers modifiés : `server/services/activations.js` (états vérifiés, moteur de dépendances serveur,
  assistant guidé, activation contrôlée, concurrence), `server/routes/index.js` (4 routes /staff/owner/activations),
  `public/js/owner/v-activations.js` (fiches, assistant, matrice), `public/css/owner-modern.css` (styles),
  `test/staff-routes-guard.test.js` (matrice de comptage), plus les deux nouveaux tests.
- Tests ajoutés : `test/capabilities-registry.test.js` (sans base), `test/centre-activations-guide.test.js` (PostgreSQL).
- Preuves : les deux tests passent ; le test de base TASK-021 passe toujours ; suite complète exécutée sous Node 22 (version CI).
- Limite : l'envoi vers GitHub n'a pas abouti (aucune authentification disponible dans cet environnement) ;
  les commits sont prêts en local sur une branche dédiée, le diff est livré.
- Règles persistantes : propriétaire seul responsable des fusions ; pas de force-push ; aucune écriture en production.
