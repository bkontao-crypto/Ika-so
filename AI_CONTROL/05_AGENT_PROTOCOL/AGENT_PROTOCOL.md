# Protocole commun des agents

## Prise de tâche
1. Lire le point d'entrée et les fichiers de suivi ciblés.
2. Vérifier que la tâche est autorisée et qu'aucun autre agent n'est actif dessus.
3. Vérifier l'état Git et le travail existant.
4. Confirmer l'objectif, le périmètre et les critères d'acceptation.
5. Ne commencer les changements qu'après autorisation requise.

## Exécution
- Travailler sur la branche convenue.
- Faire des changements ciblés et cohérents.
- Tester les changements pertinents.
- Mettre à jour la documentation et le suivi.
- Commiter régulièrement sans inclure de secrets.

## Pause / fin de session
- Déclarer explicitement `EN PAUSE` ou `SESSION TERMINÉE`.
- Mettre à jour la tâche et la fiche de relais.
- Commit intermédiaire et push si possible et autorisé.
- Décrire précisément le point de reprise.
- Ne pas demander à un autre agent de prendre la suite automatiquement.

## Reprise
L'utilisateur choisit manuellement l'agent entrant. Celui-ci vérifie l'état Git, la branche, le diff, les commits, les tests et le relais, puis continue uniquement le travail restant. Un seul agent actif à la fois.

## Livraison
L'agent qui termine la tâche prépare le rapport, les tests, la documentation et la PR. Il ne fusionne pas. La fusion attend l'approbation explicite de l'utilisateur.
