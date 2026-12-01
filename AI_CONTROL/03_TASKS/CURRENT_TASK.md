# Tâche en cours

- Statut : TASK-015 EN COURS — Phase 5, lot 6 : dossiers de transactions immobilières.
- Autorisation : « Commencez le développement » — propriétaire, 2026-12-01.
- Niveau : C pour toute migration ; PR à fusionner par le propriétaire. Aucune fusion par l'agent.
- Branche : `feature/task-015-transactions`.
- PR brouillon : n°95 — https://github.com/bkontao-crypto/Ika-so/pull/95.
- Étape 1 : règles pures et tests ajoutés (`server/lib/transaction-rules.js`, `test/transaction-rules.test.js`). - CI initiale : 817/818 tests ; échec isolé dans le nouveau test TASK-015, causé par une regex de date trop échappée. Correction appliquée au commit `85413ba0135de477bd4298b14d5b4efc7f10e08f` ; deux exécutions CI (push et PR) sont en cours, résultat final non encore disponible.
 Aucun test local exécuté.
- Décisions métier : payeur prévu = agence ou propriétaire (modèle A) ; bénéficiaire prévu = IKA SÔ ; barème = PENDING, aucun taux inventé.
- Garde-fou juridique : `docs/juridique/note-cadre-juridique-mali.md` interdit actuellement toute commission sur transaction tant qu'un avis professionnel préalable n'a pas confirmé le statut réglementaire. Le suivi transactionnel peut avancer, mais aucune commission ne sera calculée, exigible, inscrite au journal ou payable.
- Retraits : rester désactivés ; aucun changement aux réglages ni à l'exécution des retraits.
- Blocage migrations : sauvegarde chiffrée et restauration testée sur base jetable non démontrées. Ne pas exécuter de migration ni toucher Neon/Render/production. Toute migration préparée dans une PR reste non exécutée.
- Exclusions : aucune fusion, aucun déploiement, aucun appel de paiement réel, aucune écriture financière, aucun retrait, aucune modification des règles existantes de commission d'apporteurs.
- Prochaine action : laisser finir la CI, corriger tout échec ; ensuite préparer la persistance/API seulement après levée des prérequis de sauvegarde/restauration.
