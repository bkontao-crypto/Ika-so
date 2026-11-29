# Tâche en cours

- ID : TASK-000
- Titre : Activation du système multi-agents AI_CONTROL
- Statut : `EN ATTENTE D'APPROBATION`
- Agent actif : Claude (claude.ai, projet « Ika So »), session du 2026-11-29
- Branche : `docs/task-000-activation-ai-control`, créée depuis la branche principale au commit `50ff2d1`
- PR : brouillon ouvert depuis cette branche, non fusionné
- Autorisation utilisateur : accordée le 2026-11-29 (voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`)
- Périmètre approuvé : documentation et modèles uniquement. Aucun code applicatif, aucune migration, aucun workflow, aucune production.

## Objectif
Rendre le système AI_CONTROL utilisable par plusieurs agents sans réexpliquer le projet, en l'articulant avec les documents de suivi déjà en usage (fiche de reprise, suivi d'exécution, directive générale).

## Critères d'acceptation
- [x] Procédure de démarrage unique (`00_START_HERE.md`, `PROMPT_DEMARRAGE_AGENT.md`, `AGENTS.md`, `CLAUDE.md`).
- [x] Source du relais désignée : `ETAT_REPRISE_AGENT.md` ; verrou : ce fichier.
- [x] Statuts harmonisés et reliés à ceux du suivi d'exécution.
- [x] Un seul modèle de PR (celui de `.github/`).
- [x] Autorisations et décisions consignées avec date.
- [x] Règle de numérotation des migrations.
- [x] Tableau de bord initial, sans donnée inventée (`TASK_BACKLOG.md`).
- [ ] CI vert sur la PR (à lire dans la PR, non consigné ici).
- [ ] Approbation de l'utilisateur.

## Terminé et vérifié
- Fichiers de la PR relus à l'écriture ; aucune ligne ne contient seulement un nom de branche (garde-fou `test/depot-integrite.test.js`), contrôle visuel.
- Rapport d'audit : `AI_CONTROL/08_REPORTS/2026-11-29_TASK-000_AUDIT.md`.

## Non modifié volontairement
`ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md`, `README.md`, `.github/workflows/ci.yml`, tout le code, les migrations et la production.

## Reste à faire
- Utilisateur : relire la PR, décider de la fusion.
- Après fusion approuvée : un agent vérifie la fusion, passe TASK-000 à `VÉRIFIÉE` et remet ce fichier à l'état « aucune tâche ».
- Actions du propriétaire que les agents ne peuvent pas faire : protections de branche (voir `06_GITHUB/GITHUB_WORKFLOW.md`), adresse e-mail Git à corriger.

## Prochaine action exacte
L'utilisateur relit la PR de TASK-000 et l'approuve ou demande des changements. Aucun agent n'agit d'ici là.
