# Registre des autorisations

Consigner chaque autorisation importante avec :
- tâche et périmètre exact ;
- date et formulation de l'accord ;
- opérations autorisées ;
- exclusions explicites ;
- éventuelle date d'expiration ou condition.

Une autorisation ne s'étend pas automatiquement à une autre tâche, à la production, à une migration destructive ou à une fusion.

## Autorisations accordées

### TASK-000 : activation du système AI_CONTROL
- Date : 2026-11-29.
- Formulation : mission d'initialisation (audit puis arrêt, aucune modification avant accord) ; après le rapport d'audit et la proposition « option B révisée », réponse de l'utilisateur : « faites toutes vos recommandations ».
- Opérations autorisées : créer une branche dédiée, modifier ou créer les fichiers de documentation et de modèles listés dans la PR, ouvrir une PR en brouillon, lire l'état du CI.
- Exclusions explicites : aucune fusion ; aucune modification de `.github/workflows/ci.yml` (la recommandation `permissions: contents: read` reste à autoriser séparément) ; aucun code applicatif ; aucune migration ; aucune opération sur la production, Neon ou Render ; `ETAT_REPRISE_AGENT.md`, `SUIVI_EXECUTION.md` et `README.md` non modifiés.
- Condition : aucun autre agent actif pendant l'exécution. L'utilisateur ne l'a pas confirmé explicitement ; l'agent a constaté que la branche principale n'avait pas changé entre l'audit et la création de la branche (commit `50ff2d1`).
- Expiration : à la fusion ou à la fermeture de la PR de TASK-000.
