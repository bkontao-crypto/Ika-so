# Tâche en cours

- Statut : TASK-015 EN COURS — Phase 5, lot 6 : dossiers de transactions immobilières.
- Autorisation : « Commencez le développement » — propriétaire, 2026-12-01.
- Niveau : C pour toute migration ; PR à fusionner par le propriétaire. Aucune fusion par l'agent.
- Branche : `feature/task-015-transactions`, créée depuis `main` ; aucune autre PR ouverte constatée au démarrage.
- Périmètre autorisé : dossiers de location et de vente, statuts, justificatifs, historique, règles pures et interfaces nécessaires ; tests ; documentation et PR.
- Décisions métier : payeur prévu = agence ou propriétaire (modèle A) ; bénéficiaire prévu = IKA SÔ ; barème = PENDING, aucun taux inventé.
- Garde-fou juridique : le dossier `docs/juridique/note-cadre-juridique-mali.md` interdit actuellement toute commission sur transaction tant qu'un avis professionnel préalable n'a pas confirmé le statut réglementaire. Développer le suivi transactionnel, mais garder la commission non calculée, non exigible, non inscrite au journal et non payable.
- Retraits : rester désactivés ; aucun changement aux réglages ni à l'exécution des retraits.
- Blocage migrations : les prérequis du dépôt (sauvegarde chiffrée et restauration testée sur base jetable) ne sont pas démontrés. Ne pas exécuter de migration ni toucher Neon/Render/production. Le code de migration éventuel doit rester dans la PR et être soumis au clic du propriétaire après confirmation des prérequis.
- Exclusions : aucune fusion, aucun déploiement, aucun appel de paiement réel, aucune écriture financière, aucun retrait, aucune modification des règles existantes de commission d'apporteurs.
- Prochaine action : première étape sans migration : règles métier pures et tests ; puis dossier technique et demande de validation séparée avant toute migration ou activation de commissions.
