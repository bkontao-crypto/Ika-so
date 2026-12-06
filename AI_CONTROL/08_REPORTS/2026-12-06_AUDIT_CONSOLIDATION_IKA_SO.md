# AUDIT DE CONSOLIDATION IKA SÔ — PHASE 0

- Date : 6 décembre 2026
- Dépôt : `bkontao-crypto/Ika-so`
- Référence examinée : branche `main`, commit `431e86f18b3dc03710fd53dd66c77eb29dd4361d`
- Ordonnance : `IKA_SO_Ordonnances_Consolidees_Version_1.pdf`, v1.0 du 03/11/2026, notamment §§2, 21 à 25.
- Décisions du propriétaire : ambition complète ; progression par lots ; interfaces unifiées par domaine métier.
- Nature : audit statique du code et des documents GitHub. Aucun code applicatif, aucune migration, aucune donnée, aucune configuration Render/Neon et aucune production modifiés.
- État du dépôt : TASK-033 / PR #200 a été fusionnée dans `main` le 06/12/2026 à 19:25 UTC. La branche de travail précédente n'est donc plus la base à reprendre.
- CI de référence : GitHub Actions run #4373 / ID `47691312837`, sur le commit de référence ; étapes `npm ci`, `npm run stamp-sw:check` et `npm test` réussies. Cela ne constitue pas une recette de production.

## 1. Conclusion exécutive

Le rapport de doublons transmis précédemment est utile, mais il doit être actualisé après l'intégration de TASK-033. Le Centre des activations est désormais construit autour d'un registre canonique : 15 capacités, 6 familles, dépendances obligatoires/options/protections séparées, contrôles réels et commandes officielles documentées.

Le changement majeur est que le Centre ne propose plus de bouton d'écriture pour chaque réglage. Quatre commandes restent pilotables directement dans le Centre (Commentaires, Avis, Messagerie, Collecte d'audience). Les autres capacités sont affichées en lecture seule et renvoient vers leur écran métier officiel. Cela résout une grande partie des doublons d'écriture d'interface signalés en A.2 à A.7, mais deux renvois sont encore incorrects et l'API générique d'activation doit être vérifiée pour s'assurer qu'elle respecte cette séparation.

La consolidation doit donc porter sur les véritables doublons persistants, la lisibilité des parcours et les données de référence. Il ne faut pas supprimer mécaniquement les écrans ou les tables qui ont des responsabilités métier différentes.

## 2. Requalification des 27 constats

| ID | État sur le HEAD actuel | Constat vérifié / décision |
|---|---|---|
| A.1 Logo | **CONFIRMÉ — À CORRIGER** | `seoSection()` écrit `platform_logo` via `/staff/owner/logo` et `stats.saveLogo()`. `headerSection()` téléverse puis publie aussi le logo via `/staff/site-header/logo` et `site-header.save()`. Deux parcours, deux validations et deux permissions pour la même clé. |
| A.2 CRM / Premium | **PARTIELLEMENT RÉSOLU** | L'écran Apparence reste l'écran officiel d'écriture. Le Centre des activations affiche désormais ces capacités en lecture seule et renvoie vers Apparence. Le service conserve toutefois une écriture générique par clé ; la séparation entre commandes centrales et commandes métier doit être garantie côté route/service, pas seulement par l'interface. |
| A.3 Conditions & exceptions | **PARTIELLEMENT RÉSOLU** | Même évolution : `#/rules` reste l'écran officiel ; le Centre ne doit que lire et renvoyer. Vérifier que l'API générique ne crée pas un second canal non documenté. |
| A.4 Paiement en ligne | **DOUBLON D'INTERFACE RÉSOLU, LIEN ERRONÉ** | L'écran officiel est `#/payment-settings` (`paymentSettingsView`), tandis que le registre d'activations pointe encore vers `#/payments` (`paymentsView`). Corriger le registre et sa fiche d'instruction. |
| A.5 Badge Étoile | **DOUBLON D'INTERFACE RÉSOLU, LIEN ERRONÉ** | Les réglages sont dans `#/star-settings` ; le registre renvoie encore vers `#/trust`, qui est l'écran Confiance & vérifications. Corriger le registre et sa fiche. |
| A.6 Journal de connexions | **PARTIELLEMENT RÉSOLU** | `#/customize?tab=security` reste l'écran officiel ; le Centre affiche l'état et renvoie vers cet écran. Contrôler la route générique d'écriture et conserver la distinction entre journal de connexions et audit des actions sensibles. |
| A.7 Services / consentement | **PARTIELLEMENT RÉSOLU** | `#/customize?tab=services` reste l'écran officiel ; le Centre affiche l'état et renvoie vers cet écran. Même vérification de la route générique. |
| A.8 Consentement analytique | **CONFIRMÉ — À UNIFIER** | `accountSettings()`, intégrée dans « Mon profil », et le bloc de réglages de `mon-profil.js` écrivent tous deux sur `PUT /me/analytics-consent`. Un seul contrôle visible doit piloter cette préférence. |
| A.9 Préférences de notification | **DOUBLON DANS DU CODE ORPHELIN** | `accountSettings()` est utilisé dans le profil. `compte-unifie.js` contient un autre formulaire `/me/notify-prefs`, mais cette page n'est pas routée. Ce n'est donc pas deux écrans actifs ; supprimer ou réaffecter le code mort après décision de parcours. |
| A.10 MFA | **FAUX POSITIF PARTIEL** | `#/mfa` sert à la politique MFA administrative ; `mfaSecurityCard()` sert à l'enrôlement et à la sécurité du compte personnel. Le statut peut être partagé, mais les responsabilités ne doivent pas être fusionnées. |
| B.11 Demandes Premium | **DOUBLON D'AFFICHAGE CONFIRMÉ** | Le hub `#/requests` et l'écran Paiements présentent les demandes de `ika_premium_requests`. Le hub est une vue de synthèse, l'écran Paiements porte le traitement détaillé. Cible : une file unifiée avec filtres et actions, en conservant les droits. |
| B.12 Mises à la une | **DOUBLON D'AFFICHAGE CONFIRMÉ** | Le hub et `listingsView` affichent les demandes de `ika_featured_requests`. Unifier la file et conserver la décision métier actuelle. |
| B.13 Demandes annonceur | **DOUBLON D'AFFICHAGE CONFIRMÉ** | Le hub et l'écran Agences présentent les demandes de `ika_advertiser_applications`. Unifier l'entrée et le traitement. |
| B.14 Annonces à valider | **DOUBLON D'AFFICHAGE CONFIRMÉ** | Le hub et la file de modération présentent les annonces `PENDING` de `ika_listings`. Une file unique doit proposer les filtres et actions de modération. |
| B.15 Alertes | **PAS UN DOUBLON DE DONNÉES** | `/staff/alerts` porte les alertes programmées des membres (recherches enregistrées, `ika_saved_searches`). Les alertes de `/staff/trust` proviennent du moteur de confiance (`ika_alerts`). Les deux écrans ont des noms proches mais des objets métier différents ; les renommer clairement, ne pas fusionner les données. |
| B.16 Signalements de personnes | **DOUBLON CONFIRMÉ** | Les vues Confiance et Réclamations lisent les signalements de personnes dans `ika_user_reports`. Unifier la file et les actions de classement, avec une permission commune correctement contrôlée. |
| B.17 Signalements d'annonces | **DOUBLON CONFIRMÉ** | Les vues Annonces & modération et Réclamations s'appuient sur les signalements d'annonces de `ika_reports`. Unifier la file sans perdre les fonctions de réclamation, d'affectation et de résolution. |
| B.18 Tarifs / catalogues | **À RECONCILIER — NE PAS SUPPRIMER** | `ika_commercial_products` est le catalogue commercial central récent ; `ika_offers` est conservée et reliée par `legacy_offer_code`. Il s'agit d'une coexistence avec pont de compatibilité, pas d'une preuve suffisante de deux catalogues indépendants à supprimer. Cartographier les produits, codes et prix avant de choisir la source canonique. |
| B.19 Économie / catalogue / paiements | **REGROUPEMENT UX RECOMMANDÉ** | Configuration de monétisation, catalogue et gestion des paiements/offres correspondent à des niveaux différents. Les réunir sous un espace « Gestion commerciale » à onglets, sans confondre leurs responsabilités ni leurs sources de données. |
| B.20 Audit / activité | **ALIAS D'UNE MÊME VUE** | `audit` et `activity` appellent `activityView()`, avec un preset audit. Un seul journal avec filtres/presets et deux liens profonds rétrocompatibles suffit. |
| B.21 Personnalisation / alias | **ALIAS INTENTIONNELS** | `settings`, `homepage`, `seo` ouvrent des onglets de `customize`. Les conserver pour les liens existants, mais ne présenter qu'une entrée de navigation Personnalisation. |
| C.22 Valeurs par défaut de l'accueil | **CONFIRMÉ — À UNIFIER** | `home.js` conserve une constante de bannière devenue inutilisée puisque `homePage` délègue à `home-sections.js`. `home-sections.js` et `homepage-settings.js` ont des valeurs divergentes, notamment le titre et le sous-titre. Le serveur doit être la source canonique ; le fallback client doit être aligné. |
| C.23 Textes accueil / layout | **CHEVAUCHEMENT À CARTOGRAPHIER** | `homepageSection` et `layoutSection` écrivent dans deux services/configurations. Il faut inventorier les champs réellement communs avant de les fusionner ; image/hero et ordre/sections ne sont pas nécessairement le même réglage. |
| C.24 Nom du site / titre SEO | **DISTINCTION MÉTIER À CLARIFIER** | `platform_name` est l'identité de marque affichée ; `seo_title` est le titre destiné au référencement. Ce ne sont pas nécessairement des doublons. Renommer les champs dans l'interface pour distinguer « Nom de marque » et « Titre SEO ». |
| D.25 Page `compte-unifie.js` | **PAGE ORPHELINE CONFIRMÉE** | Le fichier existe mais n'est pas monté par le routeur public. `#/profil` charge `mon-profil.js`. Ne pas réactiver une seconde page de compte ; décider de conserver comme archive ou retirer le code mort dans une étape autorisée. |
| D.26 `#/profil-legacy` | **LIENS MORTS CONFIRMÉS** | Les liens de `compte-unifie.js` pointent vers une route absente. Ils sont dans du code non monté ; les corriger ou retirer avec la page orpheline. |
| D.27 `#/aide` | **LIENS MORTS À CORRIGER** | Les liens repérés dans les centres d'aide renvoient vers une route publique qui n'existe pas dans le routeur. Choisir une page d'aide existante ou créer une route dans une tâche ultérieure. |

## 3. Lectures partagées et couplage

Les lectures répétées de `/me/center/access`, `/me/listings`, `/listings/:id`, `/me/proofs`, `/offers`, `/me/favorites`, `/me/advertiser-applications`, `/me/payments` et `/advertisers/:id` ne sont pas, à elles seules, des doublons de données. Elles indiquent des composants qui recalculent ou rechargent des informations partagées. Une couche de lecture commune peut réduire les divergences, à condition de respecter le cache privé, l'isolation par compte et les règles de permission.

## 4. Architecture cible recommandée

1. **Paramètres canoniques** : un seul éditeur par réglage, un seul service d'écriture, validations et permissions identiques. Le Centre des activations affiche l'état, les dépendances et un lien officiel quand le réglage appartient à un écran métier.
2. **Demandes & modération** : une file unifiée par catégories (annonces, annonceurs, Premium, mise à la une, signalements). Les détails et actions s'ouvrent dans un tiroir ou un panneau contextuel ; une seule source de données et une seule logique de décision par type.
3. **Gestion commerciale** : un espace de navigation avec sous-sections « Configuration », « Catalogue », « Commandes », « Paiements », « Offres héritées » tant que la compatibilité `legacy_offer_code` subsiste. Ne migrer les prix qu'après une cartographie des références et tests de non-régression.
4. **Accueil et identité** : source unique pour le nom de marque, source unique pour les valeurs de bannière, séparation explicite entre contenu du hero et structure des sections.
5. **Compte utilisateur** : un seul écran actif pour les préférences, consentements, notifications et MFA personnel ; conserver l'écran MFA administratif distinct.
6. **Journaux et navigation** : un journal d'activité avec presets, alias historiques conservés mais non dupliqués dans le menu.
7. **Lectures partagées** : contrats de données communs, invalidation explicite et réponses privées non mises en cache entre comptes.

## 5. Ordre de mise en œuvre proposé

| Lot | Contenu | Risque / dépendance |
|---|---|---|
| 0 | Audit Phase 0 et architecture cible (présent rapport) | Aucun changement applicatif |
| 1 | Paramètres : logo, consentement, registre des activations et renvois | Contrôles d'accès, validation et API |
| 2 | Demandes et signalements : files unifiées, actions et historique | Permissions, workflows et notifications |
| 3 | Gestion commerciale : catalogue canonique, compatibilité offres héritées | Prix, commandes, paiements, données historiques |
| 4 | Accueil, identité, valeurs par défaut et contenus | SEO, cache et rendu public |
| 5 | Compte utilisateur, MFA, alias, pages orphelines et liens | Parcours existants, compatibilité des URL |
| 6 | Lectures communes, performance et observabilité | Cache privé, isolation et invalidation |
| 7 | Recette générale, sécurité, responsive et non-régression | CI, PostgreSQL, navigateur, préproduction |

## 6. Garde-fous avant toute intervention structurelle

- Préserver les données, les identifiants, les historiques et les relations.
- Aucune suppression de table, colonne, route ou page sans inventaire des consommateurs et stratégie de compatibilité.
- Aucune migration avant lecture de `DATA_SAFETY.md`, sauvegarde prouvée sur copie et rollback documenté.
- Les décisions commerciales (prix, offres, activation de paiements, remboursements) ne seront pas modifiées implicitement.
- Les permissions sont vérifiées côté serveur ; le masquage d'un bouton ne suffit pas.
- Les préférences et consentements des membres ne sont pas présumés ni réinitialisés.
- Chaque lot inclura tests ciblés, tests PostgreSQL, non-régression, contrôle Service Worker si `public/` change et recette navigateur quand pertinente.
- Aucune fusion, aucun déploiement, aucune modification Render/Neon/production dans cette phase.

## 7. Éléments non vérifiés

- Production Render et base Neon : non consultées.
- Parcours réels navigateur/Android/iPhone : non exécutés dans cet audit.
- Appels fournisseurs SMS, e-mail, WhatsApp et paiements : non exécutés.
- Sauvegarde distante et restauration : non exécutées.
- Données réelles des tables : non consultées.
- Aucun test local exécuté dans cette session ; la preuve de qualité disponible est le workflow CI du commit de référence indiqué plus haut.

## 8. Décision attendue

La Phase 0 est achevée. Conformément à l'Ordonnance consolidée §25, la suite structurelle ne démarre qu'après validation du diagnostic et de l'architecture cible. Les décisions déjà exprimées (complet, progressif, interfaces unifiées) sont intégrées au plan ; aucune préférence technique ordinaire supplémentaire n'est requise.
