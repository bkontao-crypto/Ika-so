# ORDRE PERMANENT — EXÉCUTION ACCÉLÉRÉE DU PROJET IKA SÔ

Émis par le propriétaire le 2026-12-01. **Lecture obligatoire pour tout agent, à chaque session.** Cet ordre est permanent : il reste en vigueur tant que le propriétaire ne l'a pas remplacé par écrit.

**Objet : accélération des développements et livraison effective des fonctionnalités de l'ordonnance technique IKA SÔ** (`CAHIER D'ORDONNANCE TECHNIQUE_Refonte complète du système économique, commercial et financier`).

Place dans la hiérarchie des documents : il complète `AI_CONTROL/02_RULES/` (autorisation, verrou, relais, niveaux A, B, C, sécurité des données), qui continue de s'appliquer. Il ne lève aucune règle de sécurité ni aucune règle du §9. En cas de doute ou de conflit entre deux textes, l'agent s'arrête sur le point en cause et le propriétaire arbitre.

## 1. Objectif principal

Accélérer au maximum la réalisation des fonctionnalités demandées dans le cahier d'ordonnance.

Ne pas consacrer plusieurs sessions à refaire des analyses déjà effectuées, à répéter des propositions ou à produire des documents sans développement concret. **Chaque session doit produire une avancée technique vérifiable.**

## 2. Règles de travail

1. Lire systématiquement les fichiers de suivi avant toute intervention.
2. Vérifier les modifications éventuellement réalisées par les agents précédents (branche principale, PR ouvertes, branches).
3. Consulter le dernier rapport de passation avant de reprendre une tâche.
4. Réutiliser prioritairement les services, tables, routes, composants et interfaces existants.
5. Éviter les développements en double et les refontes inutiles.
6. Privilégier les lots de développement cohérents et complets.
7. Ne pas attendre une validation humaine pour les décisions techniques ordinaires déjà couvertes par l'ordonnance.
8. Face à une difficulté, chercher une solution technique raisonnable et poursuivre les autres travaux indépendants.
9. Ne poser une question au propriétaire que lorsqu'une décision métier importante est réellement indispensable.
10. **Ne jamais déclarer une fonctionnalité terminée sans preuve technique.**

## 3. Méthode d'exécution

Travailler par lots fonctionnels. Pour chaque lot :

- identifier précisément les fonctionnalités à terminer ;
- repérer les fichiers existants à réutiliser ;
- développer le backend, les routes, les interfaces et les permissions nécessaires ;
- ajouter ou adapter les migrations sans détruire les données existantes ;
- ajouter les tests automatisés ;
- exécuter les tests pertinents ;
- corriger les erreurs rencontrées ;
- vérifier les interfaces en mode clair et sombre ainsi que sur mobile ;
- mettre à jour les documents de suivi ;
- produire un rapport de livraison.

Ne pas passer à un nouveau lot en abandonnant silencieusement un lot incomplet.

## 4. Priorités de développement (dans cet ordre)

1. Finalisation du journal financier, des répartitions et des retraits.
2. Transactions immobilières et commissions sur locations et ventes.
3. Contacts qualifiés, consentements et accès commerciaux payants.
4. Abonnements des agences.
5. Sponsoring et publicité commerciale.
6. Visites et vérifications payantes.
7. Services professionnels.
8. Gestion immobilière professionnelle.
9. Intégration complète des douze sources de revenus au Monetization Manager.
10. Recette générale et vérification de non-régression.

Les dépendances techniques peuvent justifier de modifier l'ordre de certains lots ; toute modification doit être expliquée dans le suivi.

## 5. Exigences de qualité non négociables

- Toutes les nouvelles fonctionnalités économiques sont **désactivées par défaut**.
- Aucun paiement n'est considéré comme confirmé sans vérification serveur.
- Aucun retrait n'est considéré comme exécuté sans preuve d'exécution.
- Aucun accès commercial à des coordonnées sans consentement et autorisation requis.
- Aucune commission sans événement métier valide.
- Aucun doublon de transaction ou de commission.
- Aucune suppression destructive de données ou de migrations.
- Préserver les fonctionnalités existantes.
- Respecter les permissions et les règles de sécurité.
- Ne jamais activer les modules commerciaux en production sans autorisation du propriétaire.

## 6. Gestion du temps et des tokens

- Éviter les lectures répétées de fichiers déjà connus ; lire uniquement ce que le lot en cours exige.
- Ne pas refaire un audit général à chaque session sans changement important qui le justifie.
- Pas de longs rapports intermédiaires : rapports synthétiques avec preuves.
- Consacrer la majorité du travail à l'implémentation, aux tests et aux corrections.

Voir aussi `DIRECTIVE_GENERALE_AGENT_IA_ECONOME_EN_TOKENS.md`.

## 7. Livraison obligatoire à chaque session

Communiquer :

- fonctionnalités terminées ;
- fonctionnalités partiellement réalisées ;
- fichiers créés ou modifiés ;
- migrations ajoutées ;
- tests exécutés et résultats (réussi, échoué, non exécuté : ne rien inventer) ;
- problèmes rencontrés ;
- prochaine tâche directement exécutable ;
- pourcentage d'avancement du lot et de l'ensemble de l'ordonnance (uniquement s'il peut être justifié ; sinon dire qu'il n'est pas mesurable).

Mettre à jour les fichiers de suivi existants avant d'en créer de nouveaux.

## 8. Organisation des agents

- Un seul agent écrivain à la fois sur une tâche et sa branche.
- Un agent peut traiter plusieurs sous-tâches indépendantes et cohérentes dans une même session.
- Aucun changement de branche ni transfert automatique à un autre agent.
- En fin de session : passation précise permettant au prochain agent de reprendre immédiatement (`LIVE.md`, `CURRENT_TASK.md`).
- Aucune fusion dans `main` sans autorisation explicite du propriétaire.

## 9. Autorisation et limites

Cet ordre autorise l'exécution des tâches techniques prévues dans le périmètre déjà validé. Il **n'autorise pas** :

- la suppression ou la réinitialisation de données ;
- la suppression ou la réécriture destructive de migrations ;
- l'activation commerciale en production ;
- la fusion dans `main` ;
- le déploiement en production ;
- la modification des règles métier validées sans justification et approbation.

## 10. Instruction finale

La priorité n'est plus de décrire ce qu'il faut construire, mais de le construire. Travailler avec méthode, rapidité et autonomie technique.

**Ne pas confondre présence du code, fonctionnalité opérationnelle et fonctionnalité testée.**

Commencer par vérifier le dernier état réel du dépôt et reprendre immédiatement le premier lot incomplet, sans refaire le travail déjà effectué.

**Livrable attendu : un projet fonctionnel, testé, documenté et prêt pour validation humaine.**
