# IKA SÔ — Envoi des newsletters par lots de 500

Date : 2026-12-04  
Branche : `fix/task-025-newsletter-batch-limit-2026-12-04`  
Dépendance : PR #160 (suivi individuel des livraisons)

## Défaut constaté

L'envoi sélectionnait au maximum 500 abonnés puis pouvait marquer la campagne comme envoyée, même si d'autres abonnés consentants n'avaient pas encore été traités. Les destinataires déjà envoyés pouvaient aussi rester en tête de sélection lors d'une relance.

## Modifications

- La sélection est maintenant propre à la campagne et exclut les destinataires déjà `SENT`, `SENDING` ou `UNKNOWN`.
- Les refus explicites `FAILED` peuvent être retentés, avec un maximum de trois tentatives par destinataire.
- Les lots restent limités à 500 destinataires pour maîtriser la durée et la charge d'une requête.
- Après chaque lot, le service calcule les compteurs globaux de livraison et le nombre de destinataires encore éligibles.
- La campagne reste en brouillon si d'autres lots sont à traiter ; une relance reprend au prochain lot sans renvoyer les messages confirmés.
- La campagne ne passe à `SENT` que lorsque tous les destinataires consentants sont traités sans échec ni résultat incertain.
- Les échecs épuisés et les résultats incertains restent visibles et nécessitent une vérification.

## Tests ajoutés / adaptés

- Test avec 501 abonnés : premier lot de 500, deuxième lot de 1, aucune omission et aucun doublon.
- Tests de relance après refus explicite : le destinataire déjà envoyé est exclu.
- Tests de résultats incertains : pas de renvoi automatique.
- Vérification des compteurs globaux et du nombre restant.

## Sécurité / exploitation

- Aucun e-mail réel envoyé.
- Aucune donnée d'abonné réelle utilisée.
- Aucun déploiement ni migration de production.
- PR en brouillon, empilée sur PR #160.
