# Relais — pointeur

Ce fichier ne contient aucun état de tâche. Ne rien y recopier.

- `LIVE.md` : état temporaire et prochaine action exacte.
- `AI_CONTROL/03_TASKS/CURRENT_TASK.md` : verrou, agent, branche, autorisation et périmètre.
- `ETAT_REPRISE_AGENT.md` : décisions et état durable, à lire seulement si nécessaire.
- `HANDOVER_TEMPLATE.md` : format de passation si une nouvelle fiche est nécessaire.

## Contrôle de reprise
1. Vérifier que l'agent précédent a déclaré sa pause ou sa fin de session.
2. Vérifier branche, PR, dernier commit et changements déjà poussés.
3. Relire uniquement les fichiers touchés et les preuves des étapes non cochées.
4. Confirmer l'autorisation et le niveau dans CURRENT_TASK/APPROVALS.
5. Reprendre à la prochaine action exacte ; ne pas refaire les étapes cochées.
6. Mettre à jour LIVE après l'étape, puis CURRENT_TASK à la pause/fin.

L'utilisateur choisit manuellement l'agent suivant. Aucun relais automatique.
