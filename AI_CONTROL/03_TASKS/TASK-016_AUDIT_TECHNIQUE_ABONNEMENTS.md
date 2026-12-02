# TASK-016 — Audit technique en lecture seule des abonnements agences

Date de l'audit : 2026-12-02
Référence code : branche `main`, HEAD observé `62fd34b604996cda279425a8eb9d3c7d01bb0c61` (base de la PR documentaire #103).
Méthode : lecture statique des fichiers du dépôt et examen des tests automatisés. Aucun appel d'API de production, aucune requête SQL sur la base réelle et aucune modification de configuration.

## 1. Chaîne de disponibilité d'une formule

Le parcours `GET /api/me/agency-plans` est déclaré dans `server/routes/index.js` et appelle `services.agencySubscriptions.availablePlans(requireUser(req))`. La réponse est envoyée avec `Cache-Control: no-store`.

Dans `server/services/agency-subscriptions.js` :
1. `requireAgency(userId)` vérifie que les catégories calculées du compte comprennent `AGENCY`.
2. `availablePlans(userId)` lit les formules et leurs produits commerciaux associés.
3. Une formule est ignorée si `ika_agency_plans.active` ou `ika_commercial_products.active` est faux.
4. Pour chaque formule restante, le service appelle `monetization.check()` avec le module `SUBSCRIPTIONS`, le produit associé, son pays et la version des conditions.
5. Seules les formules autorisées par la décision serveur sont renvoyées au navigateur.

Le filtrage est donc réalisé côté serveur ; une modification de l'affichage navigateur ne permet pas de contourner les règles.

## 2. Conditions contrôlées par le Monetization Manager

Fichiers : `server/services/monetization.js`, `server/lib/monetization-policy.js`, `server/lib/account-category.js`.

Pour les produits agence, le code contrôle cumulativement :
- interrupteur général de monétisation ;
- module `SUBSCRIPTIONS` ;
- au moins une catégorie réelle du compte autorisée ; pour ce compte, la catégorie métier attendue est `AGENCY` ;
- pays du produit correspondant au pays demandé et autorisé pour le module ;
- produit existant, rattaché au bon module et actif ;
- pays actif dans le référentiel et devise du produit identique à la devise du pays ;
- configuration tarifaire valide et version des conditions acceptée.

La configuration est relue depuis la base à chaque contrôle, sans cache applicatif. Le rôle agence est déterminé par la valeur exacte `display_role = 'Agence immobilière'` dans `server/lib/account-category.js`. Une valeur de rôle différente ne produit pas la catégorie `AGENCY`.

## 3. Contrôles à l'achat et au paiement

- `POST /api/me/agency-subscription/orders` passe par `agencySubscriptions.createOrder()`.
- Le service vérifie la catégorie Agence, l'existence et l'état actif de la formule et du produit.
- Il délègue à `orders.createOrder()`, qui exécute le contrôle complet `monetization.check()` avant d'enregistrer la commande.
- `orders.pay()` refait le contrôle commercial avant de démarrer le paiement.
- La validation et l'activation recontrôlent la catégorie, l'état de la formule/du produit, le prix et la devise photographiés, ainsi que la règle de changement de formule.
- La configuration globale est protégée par `economie.modules` ; la modification des formules exige `economie.produits`. Les changements sont journalisés.

## 4. État initial prévu par les migrations et tests

Les fichiers confirment un modèle fermé par défaut :
- migration 098 : 12 modules et 84 règles de catégories initialisés désactivés ; absence de règle pays = refus ;
- migration 113 : les trois lignes de formule agence et les trois produits correspondants sont créés inactifs ;
- les produits agence sont rattachés à `SUBSCRIPTIONS`, catégorie `AGENCY`, pays `ML` et devise `XOF`.

Le test PostgreSQL `test/monetisation-pg.test.js` vérifie sur une base jetable : 12 modules désactivés, 84 règles désactivées, aucune règle pays initiale, les 7 produits TASK-016 inactifs, et les refus lorsque les niveaux général/module/catégorie/pays ne sont pas ouverts. Ces assertions décrivent le comportement d'une base de test après migrations ; elles ne prouvent pas l'état de la base de production.

## 5. Tests existants et limites identifiées

Tests examinés :
- `test/monetization-policy.test.js` : refus individuels des conditions générales, module, catégorie, pays, produit, période, prix, devise et conditions ;
- `test/monetisation-pg.test.js` : fermeture par défaut, permissions, journalisation, refus serveur, catalogue, persistance et rollback du moteur générique ;
- `test/agency-subscriptions.test.js` : règles pures de durée, prix, échéance, grâce, suspension, progression des avantages et rotation ;
- `test/agency-subscriptions-pg.test.js` : schéma, valeurs par défaut, idempotence et rollback de la migration 113 ;
- `test/agency-subscriptions-service-pg.test.js` : scénario positif d'achat agence, prix × durée, avantages figés, changement de formule, sponsoring et transitions J-7/grâce/suspension.

Améliorations de preuve à réaliser avant activation commerciale :
1. Ajouter un test d'intégration propre au service Agence vérifiant que `GET /me/agency-plans` renvoie une liste vide lorsque chacun des verrous (général, module, catégorie AGENCY, pays ML, formule et produit) est fermé individuellement.
2. Tester les refus sur `POST /me/agency-subscription/orders` et le paiement après fermeture d'un verrou entre la création de commande et le paiement.
3. Compléter le scénario agence par le parcours HTTP complet et le webhook fournisseur de test signé, plutôt que d'appeler uniquement l'activateur directement dans le test de service.
4. Ajouter les cas de compte non-agence et de valeur `display_role` inattendue sur les routes client agence.

Ces points sont des améliorations de couverture ; l'audit statique n'a pas démontré de contournement effectif.

## 6. Conclusion

Le code observé applique les verrous commerciaux côté serveur et les recontrôle au fil de l'achat et du paiement. Les réglages déclarés par le propriétaire (général OFF, module OFF, catégorie AGENCY OFF, pays ML OFF et formules OFF) expliquent à eux seuls l'absence d'offres dans l'espace Agence. Rien ne permet à ce stade de conclure à une panne du code ou à une anomalie de production.

## 7. Suite proposée

1. Ajouter les tests négatifs et le parcours webhook de test sur une branche dédiée.
2. Vérifier l'état de migration sur un environnement de recette isolé, jamais sur la base réelle sans autorisation distincte.
3. Effectuer une recette navigateur Android et bureau avec des comptes de test.
4. Soumettre les résultats au propriétaire avant toute demande d'activation, migration réelle ou déploiement.

## 8. Garde-fous

Aucun paramètre de production modifié. Aucune migration exécutée. Aucun accès ni changement Neon/Render. Aucune activation commerciale. Aucun déploiement. Aucun changement de code métier dans cette mise à jour documentaire. PR #103 laissée en brouillon, sans fusion.
