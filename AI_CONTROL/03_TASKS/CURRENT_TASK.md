# Tâche en cours — CONTACT-PUBLIC-001 / coordonnées du bloc de contact public

- Date : 09/12/2026.
- Statut : **EN COURS — PR ouverte depuis la branche, non fusionnée, CI à relever**.
- Branche : `fix/contact-cta-coordonnees-admin` (créée depuis `main`, commit de code `83525fe`).
- Autorisation : demande explicite du propriétaire le 09/12/2026 (deux captures : bloc « Une question ? » du site et Owner Center > Personnalisation du site > Identité & contact). Niveau A : interface publique seulement, aucune migration, aucune donnée.
- Objectif : relier le téléphone et l'e-mail saisis dans « Identité & contact » au bloc de contact public, au lieu des valeurs figées.
- Périmètre : `public/js/components/contact-cta.js` ; `AI_CONTROL/03_TASKS/CURRENT_TASK.md` ; `AI_CONTROL/04_HANDOVER/LIVE.md`.
- Hors périmètre : la ligne « Bamako, Mali » (aucun champ d'adresse n'existe dans l'administration) ; serveur, migration, Render, Neon, production.
- Tests applicatifs : non exécutés par l'agent. CI de la PR et recette navigateur à faire par le propriétaire.
- Prochaine action : relever la CI de la PR ; recette ; décision du propriétaire sur la ligne d'adresse (voir `AI_CONTROL/04_HANDOVER/LIVE.md`).
