# Tâche courante — TASK-047 : Observatoire mobile et lisibilité des mini-graphiques

- Date : 12/12/2026.
- Base : dernier `main` vérifié, commit `fab02ab1788dfd00d1ffe805ad2237c19ecdecf8` (PR #253 fusionnée ; PR #252 sur les axes déjà intégrée).
- Autorisation : niveau A ; demande explicite du propriétaire pour corriger l'en-tête mobile et les graphiques de l'Observatoire, avec tests et documentation. Aucune fusion par l'agent, aucun déploiement, Render, Neon ou production.
- Branche active : `fix/task-047-observatory-mobile-axes`.
- Périmètre : garder l'icône de retour au site visible à l'extrémité droite de l'en-tête sur petits écrans ; ajouter des axes interprétables aux mini-courbes KPI de l'Observatoire. Les graphiques principaux utilisent déjà les axes partagés ajoutés par PR #252.
- Fichiers applicatifs : `public/js/owner/v-observatory.js`, `public/css/owner-observatory.css`, `public/css/owner-responsive.css`.
- Tests : `test/owner-observatory-mobile.test.js` ; exécution locale non disponible dans cette session, CI push #48921972846 en cours : service-worker réussi ; tests et Docker en cours.
- Aucune modification d'API, permission, règle métier, donnée, migration ou configuration externe.
- Prochaine étape : vérifier le diff complet, ouvrir une PR en brouillon, puis contrôler CI. Aucun merge ni déploiement.
