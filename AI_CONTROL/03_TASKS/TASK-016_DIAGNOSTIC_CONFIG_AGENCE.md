# TASK-016 — Diagnostic de configuration des abonnements agences

Date du constat : 2026-12-01
Source : recette manuelle déclarée par le propriétaire depuis le compte Superadmin et le compte Agence sur le site de production. Ces valeurs sont des observations d'interface communiquées par le propriétaire, et non un contrôle direct de la base de données.

## Résultats observés

| Réglage dans Owner Center | État observé |
|---|---|
| Monétisation générale | Désactivée |
| Module Abonnements | Désactivé |
| Catégorie de comptes « Agence » dans Abonnements | Désactivée |
| Pays autorisé « Mali » dans Abonnements | Désactivé |
| Formule Standard | Désactivée |
| Formule Professionnelle | Désactivée |
| Formule Entreprise | Désactivée |

Le compte Agence affiche : « Aucune formule payante n'est proposée à votre compte pour le moment. »

## Analyse limitée aux observations

La configuration déclarée contient plusieurs interrupteurs fermés qui suffisent à expliquer que les offres ne soient pas proposées au compte Agence. Le diagnostic ne conclut pas à une panne du code, à une erreur API ou à une anomalie SQL : ces points nécessitent un audit technique distinct.

## Décision et garde-fous

- Aucun réglage n'a été modifié pendant cette vérification.
- Ne pas activer les interrupteurs en production dans le cadre de cette recette.
- La migration `113_agency_subscriptions_sponsoring.sql` demeure non exécutée sur la base réelle selon le suivi existant.
- Aucune modification Neon/Render, aucune activation commerciale, aucune migration réelle et aucun déploiement n'ont été effectués ou autorisés.
- Conserver l'activation commerciale fermée jusqu'à la validation du schéma, des API, des permissions, des paiements, des notifications et d'un plan de recette contrôlé.

## Prochaine étape proposée

Poursuivre l'audit technique en lecture seule pour confirmer les règles serveur qui contrôlent l'éligibilité des comptes agences, le filtrage pays, la disponibilité des formules et les réponses de l'API. Ensuite, définir un environnement de test contrôlé avant toute activation réelle.

## Traçabilité Git

- Tâche : TASK-016.
- PR précédente : #101 (fonctionnalités) et #102 (synchronisation documentaire post-fusion), toutes deux fusionnées par le propriétaire.
- Cette mise à jour est documentaire uniquement et doit rester dans sa propre PR jusqu'à approbation du propriétaire.
- Aucune PR ne doit être fusionnée automatiquement.
