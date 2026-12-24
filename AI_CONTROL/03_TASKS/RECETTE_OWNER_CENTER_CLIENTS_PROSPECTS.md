# Recette fonctionnelle — Owner Center « Clients & prospects »

Date de préparation : 24/12/2026  
Périmètre : PR #359, écran Superadmin « Clients & prospects » et bandeaux d'analyse Owner Center.  
Statut : **préparée, non exécutée en production**.

## 1. Conditions préalables

- Vérifier que le déploiement contenant le commit de fusion `b6d6b6994e7ced3139c7e11562b32603ed3101bc` est effectivement présent sur l'environnement testé.
- Utiliser un compte Superadmin de recette et des comptes distincts USER, MODERATOR et ADMIN.
- Pour tester un ADMIN, préparer deux cas : sans délégation et avec une délégation d'écran statistique autorisée.
- Utiliser uniquement des comptes et événements de test consentis ; ne pas créer de faux événements sur les comptes réels.
- Noter l'environnement, la version/commit déployé, la date et la taille d'écran. Ne pas utiliser de paiement réel.

## 2. Accès et sécurité

| Cas | Action | Résultat attendu |
|---|---|---|
| A1 | Ouvrir l'Owner Center comme Superadmin | Menu « Clients & croissance » puis « Clients & prospects » visible ; écran accessible. |
| A2 | Appeler `GET /api/staff/owner/audience?days=30` sans session | HTTP 401. |
| A3 | Appeler la même route comme USER | HTTP 403. |
| A4 | Appeler la même route comme MODERATOR | HTTP 403. |
| A5 | Appeler la même route comme ADMIN | HTTP 403, même si un autre écran statistique lui est délégué. |
| A6 | Appeler `GET /api/staff/owner/insights/users?days=30` comme ADMIN sans délégation | HTTP 403. |
| A7 | Déléguer précisément l'écran `users`, puis refaire A6 | HTTP 200 pour cet écran seulement ; un autre écran non délégué reste refusé. |
| A8 | Vérifier les en-têtes de réponse des deux routes | `Cache-Control: no-store`. |

Aucune délégation ne doit donner à l'ADMIN accès à l'audience nominative : `/audience` reste Superadmin uniquement.

## 3. Périodes et cohérence des chiffres

Sur l'écran, sélectionner successivement **7 jours, 30 jours, 90 jours et 1 an**.

Pour chaque période :
- le sélecteur déclenche un nouveau chargement et l'interface affiche la période active ;
- les KPI, inscriptions, entonnoir, prospects et autres répartitions se recalculent sur la période ;
- les données vides affichent un état vide explicite, sans erreur JavaScript ni faux chiffre ;
- les totaux sont cohérents avec les événements de recette connus ;
- un rafraîchissement de la page conserve un fonctionnement correct.

Appels API hors des périodes autorisées (par exemple `days=12`) : HTTP 400. Écran statistique inconnu : HTTP 404.

## 4. Contenu métier de « Clients & prospects »

| Zone | Contrôle fonctionnel | Critère d'acceptation |
|---|---|---|
| KPI | Membres, nouveaux, actifs, clients potentiels, en sommeil, visiteurs mesurés | Valeurs non négatives ; personnel exclu du total des membres ; visiteurs présentés comme mesures soumises au consentement. |
| Nouvelles inscriptions | Courbe par jour | Les dates et valeurs correspondent aux inscriptions de test sur la période. |
| Parcours des nouveaux membres | Entonnoir inscrits → intéressés → contactés → visites ; indication des paiements de la cohorte | Les étapes respectent la cohorte inscrite pendant la période ; aucune donnée d'une autre cohorte n'est ajoutée. |
| Clients potentiels à relancer | Tableau classé par score | Classement décroissant ; nom, score, visites, discussions, contacts, alertes, favoris, catégorie/quartier et dernier signal cohérents. |
| Score | Vérifier le calcul sur un jeu de test contrôlé | Visite ×5 + discussion ×4 + contact ×3 + alerte/recherche sauvegardée ×2 + favori ×1. |
| Demande face à l'offre | Comparaison par quartier | Demande issue des signaux d'intérêt ; offre issue des annonces publiées ; libellés et valeurs compréhensibles. |
| Budgets observés | Bas, médian, haut en FCFA | Calculés sur les annonces ayant suscité des signaux ; état vide si données insuffisantes. Ne pas les présenter comme des prix de transactions conclues. |
| Types de biens | Répartition par catégorie | Les catégories reflètent les signaux de recherche/intérêt observés. |
| Appareils et provenance | Graphiques d'audience mesurée | Exclure les robots ; respecter le consentement et afficher un état vide si aucune mesure. |
| Heures d'activité | Carte jour/heure | Heures explicitement indiquées comme heure du Mali ; valeurs cohérentes avec les événements de test. |
| Fidélité | Cohortes mensuelles M à M+5 | Dénominateur = taille de cohorte ; pourcentages plausibles et jamais supérieurs à 100 %. |

## 5. Confidentialité et lecture seule

- Rechercher dans les réponses API et le rendu HTML la présence d'adresses e-mail, numéros de téléphone, jetons ou secrets : **aucun ne doit être exposé**.
- Les prospects sont identifiés dans ce tableau par leur nom et leur identifiant interne pour ouvrir la fiche du compte ; les coordonnées ne sont pas affichées dans cet écran.
- Le clic sur un nom ouvre la fiche du compte attendue, sans fuite de paramètres ni changement d'identité.
- Vérifier que l'écran ne propose aucune action d'édition, d'envoi de message, de suppression ou de modification de compte.
- Vérifier qu'aucune donnée personnelle n'est mise en cache côté HTTP.

## 6. Bandeaux d'analyse des autres écrans Owner Center

Sur un échantillon représentatif, puis sur l'inventaire complet des 48 segments :
- période 7/30/90/365 jours ;
- comparaison à la période précédente ;
- courbe quotidienne, total, moyenne et meilleur jour ;
- répartition quand elle existe ;
- aucun nom ou identifiant personnel dans les bandeaux ;
- ADMIN : seuls les écrans effectivement délégués sont consultables ;
- Superadmin : accès aux écrans autorisés.

## 7. Responsive et accessibilité de base

Tester au minimum 1366 px, 768 px et 390 px, en thème clair et sombre si disponible :
- aucun débordement horizontal de la page ;
- tableaux lisibles et utilisables sur mobile ;
- navigation, sélecteur de période, boutons et liens accessibles au clavier ;
- focus visible, libellés compréhensibles, contrastes suffisants ;
- graphiques accompagnés de titres/légendes compréhensibles ;
- chargement, erreur réseau, nouvelle tentative et état vide correctement rendus.

## 8. Preuves à joindre

Pour chaque cas : résultat (PASS/FAIL/BLOCKED), environnement, commit déployé, rôle utilisé, période, capture sans donnée personnelle, statut HTTP si API, et commentaire en cas d'écart.

## 9. Règle de décision

La recette est **réussie** uniquement si tous les cas de sécurité, cohérence métier et confidentialité passent. Un cas non exécuté est **BLOCKED**, jamais PASS. Toute anomalie de données, de permissions ou de confidentialité bloque la validation. Cette recette ne vaut ni autorisation de déploiement, ni accès à Neon/Render, ni validation personnelle du propriétaire.
