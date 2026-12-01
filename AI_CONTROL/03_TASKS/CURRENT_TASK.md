# Tâche en cours

- Statut : TASK-016 — EN COURS ; recette visuelle TASK-015 mise en pause à la demande du propriétaire le 2026-12-01.
- Agent écrivain : ChatGPT (session du 2026-12-01).
- Branche dédiée : feature/task-016-abonnements-sponsoring, créée depuis main.
- Autorisation : « Commencez le développement » ; priorité TASK-016 confirmée par « Oui » à la mise en pause de la recette TASK-015.
- Niveau : C autorisé le 2026-12-01 pour créer la migration additive 113 et son rollback uniquement sur la branche dédiée ; exécution sur base réelle, production, Neon, Render, activation commerciale, fusion et déploiement restent exclus.
- Périmètre : avantages agences (§5.2), états et transitions d'abonnement (§5.3), emplacements sponsoring (§6.2), écran client d'achat ; décisions dans AI_CONTROL/03_TASKS/TASK-016_ABONNEMENTS_SPONSORING.md.
- Garde-fous : migration 113 et rollback préparés dans la branche ; aucune exécution sur base réelle, aucun changement de production, aucune activation commerciale, aucune fusion ni aucun déploiement.
- CI : workflow 1518 réussi sur le HEAD `8569f86` (`stamp-sw:check` et `npm test` réussis) ; workflow 1520 déclenché par les mises à jour documentaires.
- Décision du propriétaire confirmée le 2026-12-01 : changement de formule interdit avant l'échéance exacte ; dès l'échéance atteinte, un autre plan peut être commandé, y compris pendant la grâce qui commence après expiration. Renouvellement de la formule actuelle possible avant l'échéance. Contrôle à la création, validation et activation ; tests unitaire et PostgreSQL couvrent le refus avant échéance et l'autorisation à l'échéance.
- Prochaine action : recette réelle navigateur/Android de la page client, de l'écran Superadmin et des campagnes ; ajouter l'interface de téléversement du visuel/lien externe ; compléter les tests de remboursement et résiliation. Aucune migration réelle, activation commerciale, fusion ou mise en production sans autorisation distincte.

- Décision propriétaire reçue : aucun changement de formule (montée ou baisse) avant expiration de l'abonnement actuel ; renouvellement de la formule identique autorisé selon les règles d'achat. Contrôle service et test PostgreSQL ajoutés.
