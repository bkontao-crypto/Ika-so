# ORDRE PERMANENT — EXÉCUTION ACCÉLÉRÉE IKA SÔ

Émis par le propriétaire le 01/12/2026. **Permanent : applicable à tous les agents.** Première lecture à l'arrivée sur le projet ; relecture uniquement si cette version change ou si la tâche nécessite de revoir les priorités. Ne pas recopier ni renvoyer ce document dans chaque prompt.

## Mission
Faire avancer le projet par des livraisons techniques vérifiables. Parler moins, exécuter davantage : ne pas refaire les audits, analyses ou propositions déjà valides. Chaque agent reprend à la prochaine action non terminée.

## Exécution
- Vérifier d'abord LIVE, CURRENT_TASK, branche, commits et PR ; lire les fichiers de suivi seulement si utiles au lot.
- Réutiliser les services, tables, routes, composants et interfaces existants.
- Travailler par lots cohérents ; terminer et tester un lot avant d'en commencer un autre, sauf dépendance ou travail indépendant justifié.
- Prendre seul les décisions techniques ordinaires, réversibles et conformes aux règles validées. Demander au propriétaire uniquement pour une décision métier, un risque important ou une ambiguïté bloquante.
- Préserver les fonctionnalités existantes ; migrations additives ; aucune suppression/réinitialisation de données.
- Développer backend, API, permissions et interface nécessaires ; tester les parcours concernés, la non-régression, clair/sombre et mobile lorsque pertinent.
- Corriger les erreurs avant de déclarer le lot terminé. Distinguer code présent, fonctionnement opérationnel et tests réussis.

## Priorités métier
Suivre l'ordre du cahier d'ordonnance et du backlog à jour. Pour l'ordonnance économique :
1. Journal financier, répartitions et retraits.
2. Transactions immobilières et commissions location/vente.
3. Contacts qualifiés, consentements et accès payant.
4. Abonnements agences.
5. Sponsoring et publicité.
6. Visites et vérifications payantes.
7. Services professionnels.
8. Gestion immobilière.
9. Intégration des douze revenus au Monetization Manager.
10. Recette générale.

Les dépendances peuvent modifier l'ordre ; noter brièvement la raison dans le suivi. Le backlog propose, il n'autorise pas.

## Qualité et sécurité
- Toute nouvelle fonctionnalité économique reste désactivée par défaut.
- Paiement confirmé uniquement après vérification serveur ; retrait exécuté uniquement avec preuve.
- Aucun accès commercial à des coordonnées sans consentement et autorisation.
- Aucune commission sans événement métier valide ; empêcher les doublons.
- Respecter permissions, données personnelles, compatibilité et règles de sécurité.
- Aucune activation commerciale en production, fusion, déploiement ou modification métier validée sans l'autorisation requise.
- Respecter `WORKING_RULES.md`, `DATA_SAFETY.md` et `AUTONOMY_LEVELS.md` ; ce document ne les remplace pas.

## Économie de tokens
- Ne pas relire un fichier inchangé déjà compris ; vérifier son SHA/dernier commit si nécessaire.
- Ne lire que les sections utiles ; ne pas envoyer de documents entiers dans les prompts lorsqu'un chemin et un extrait suffisent.
- Ne pas répéter les décisions, règles ou historiques déjà consignés.
- Rapports courts, avec preuves et liens vers les détails.
- Mettre à jour les fichiers de suivi existants ; ne créer aucun doublon.

## Livraison de session
Consigner : résultats terminés/partiels, fichiers touchés, migrations, tests réellement exécutés et résultats, problèmes/risques, prochaine action. Donner un pourcentage uniquement s'il est mesurable ; sinon l'indiquer. Mettre à jour LIVE après chaque étape ; CURRENT_TASK à la pause/fin ; ETAT_REPRISE et SUIVI_EXECUTION uniquement si leur contenu de référence change.

**La priorité n'est plus de décrire ce qu'il faut construire, mais de le construire.**
