# Rapport TASK-031 — cadrage et protocole de travail

Date : 05/12/2026  
Branche : `feature/task-031-secure-chat-attachments-2026-12-05`

## Autorisation et limites
Le propriétaire autorise le développement de la tranche pièces jointes et médias sécurisés. Aucun merge automatique, aucun déploiement et aucune opération sur la production ne sont autorisés.

## Précontrôle des branches
Les recherches de branches liées à TASK-031, messagerie et médias n'ont pas retourné de branche TASK-031 préexistante. Des branches antérieures TASK-025, TASK-029 et WhatsApp existent ; elles ne doivent pas être réutilisées ou écrasées sans analyse de leur contenu. La recherche des PR récentes de l'utilisateur n'a retourné aucune PR ouverte ; cette vue n'est pas une preuve exhaustive de toutes les PR du dépôt.

## Règles permanentes
1. Avant toute création de branche, consulter les branches distantes et les PR ouvertes/non fusionnées pertinentes.
2. Examiner les commits et fichiers des branches candidates ; réutiliser ou rebaser si pertinent, ne pas créer de doublon.
3. Ne jamais introduire les marqueurs Git standards de début, séparation et fin de conflit.
4. Rechercher ces marqueurs avant commit/PR ; toute détection bloque la livraison jusqu'à résolution propre et contrôle du diff.
5. Mettre à jour les documents de suivi après chaque tranche, sans prétendre qu'un travail ou test a été réalisé s'il ne l'a pas été.

## Périmètre fonctionnel
- Ajouter des pièces jointes et médias privés à la messagerie.
- Préserver les conversations textuelles, leur historique et leurs contrôles d'accès existants.
- Reporter les vocaux, réactions, groupes et fonctions de présence aux tranches ultérieures.

## Exigences techniques à auditer et implémenter
- Stockage privé et accès par autorisation serveur à chaque lecture.
- Vérification que l'utilisateur appartient à la conversation concernée.
- Contrôle du contenu réel, du type MIME et de la taille.
- Quarantaine et analyse antimalware selon les capacités de l'infrastructure.
- Liens de téléchargement temporaires, protection IDOR, limitation de débit et journalisation sans exposer les contenus.
- Ne pas réutiliser la route publique des médias d'annonces pour des médias privés.
- Migration additive uniquement si nécessaire, après détermination du prochain numéro disponible ; rollback prudent, sans effacer les fichiers ou données utilisateur.
- Tests d'accès autorisé/refusé, isolation, fichiers falsifiés/malveillants, expiration, limites et non-régression texte.

## Directive impériale
La directive impériale fournie dans le projet a été relue. Elle impose l'exécution réelle, la continuité documentaire, les tests, l'absence de fausses confirmations et la protection des environnements de production.

## État
CADRAGE DOCUMENTÉ. Le développement applicatif et les tests de TASK-031 restent à réaliser. Aucun merge, déploiement ou migration réelle.
