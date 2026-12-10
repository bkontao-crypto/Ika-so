# Tâche en cours — TASK-044 / Corrections responsive et accessibilité

- Date : 10/12/2026.
- Statut : EN COURS — autorisation propriétaire reçue ; branche dédiée créée ; recette navigateur réelle tentée mais émulation 360/390/768 px indisponible dans l'environnement.
- Autorisation : correction frontend responsive ciblée, tests réels/accessibilité dans la limite des outils, suivi et PR brouillon ; niveau A.
- Base : main au commit e5b2cd44388400de32ca7bb9bad067dd44cccc59.
- Branche : feat/task-044-responsive-accessibility-real-tests-2026-12-10.
- Fiche : AI_CONTROL/03_TASKS/TASK-044_RESPONSIVE_ACCESSIBILITE.md.
- Périmètre code : public/js/components/chrome.js, public/css/refonte.css ; tests ciblés sans dépendance.
- Invariants : routes et logique métier inchangées ; aucun SQL, donnée, secret, dépendance, workflow, Render, Neon, production, fusion ou déploiement.
- Prochaine action : corriger le dialogue mobile public (focus/ARIA/inert), les safe-area et zones tactiles ; ajouter les tests ciblés ; exécuter CI et préparer la PR.
