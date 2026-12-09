# TASK-035 — Architecture détaillée des interfaces unifiées

- Date : 09/12/2026.
- Propriétaire : validation TASK-034 et demande explicite d'exécution de TASK-035 le 09/12/2026.
- Niveau : A — conception et documentation uniquement.
- Base : main, commit ff096a01d673b2aab4773f452115dbf9b1a4ddee.
- Branche de livraison : docs/task-035-interfaces-unifiees-2026-12-09.
- Statut : VALIDÉE PAR LE PROPRIÉTAIRE le 09/12/2026 ; PR #219 fusionnée dans main à 18:39:14 UTC ; commit de fusion 3faab63a6498f4059dbb956ade9a6a1b8cce95c9. Le Lot 1 est autorisé séparément via TASK-036.
- Rapport : AI_CONTROL/08_REPORTS/TASK-035_ARCHITECTURE_INTERFACES_UNIFIEES.md.

## 1. Objectif

Définir une architecture détaillée des interfaces IKA SÔ selon les décisions du propriétaire : ambition complète, méthode progressive, interfaces unifiées par domaine. L'architecture doit s'appuyer sur le code réel, conserver les responsabilités métier distinctes et préparer les futurs lots de développement.

## 2. Périmètre autorisé et exclusions

Autorisé :
- lecture statique du dépôt, des routes, des services, des composants et des tests ;
- conception de la navigation cible et des interfaces canoniques ;
- cartographie des API, services, permissions et données ;
- requalification des 27 constats de TASK-034 ;
- documentation et mise à jour des suivis ;
- branche dédiée et PR documentaire.

Exclu :
- modification du code applicatif ou des composants frontend ;
- modification des routes ou services API ;
- SQL, migrations ou modification des données ;
- suppression de pages, routes, tables, colonnes ou historiques ;
- accès ou modification de Render, Neon, production, secrets ou fournisseurs ;
- fusion et déploiement.

Cette autorisation ne vaut pas autorisation de commencer le développement. Chaque lot applicatif exige un accord distinct.

## 3. Sous-tâches et état réel

| ID | Sous-tâche | État | Preuve / livrable |
|---|---|---|---|
| 035-01 | Vérifier le HEAD, les PR ouvertes et la continuité TASK-034 | TERMINÉ | Main HEAD ff096a01 ; PR #201 fusionnée ; aucune PR ouverte avant création de la branche TASK-035. |
| 035-02 | Examiner le shell Owner, la navigation, les vues et alias | TERMINÉ | public/js/owner/main.js, v-modules.js, v-customize.js, v-activations.js, v-activity.js. |
| 035-03 | Examiner les routes et gardes serveur | TERMINÉ | server/routes/index.js ; requireOwnerGate, requireOwnerModule, requireTrustAccess. |
| 035-04 | Examiner les services et sources de données | TERMINÉ | requests-hub, activations, site-header, homepage-settings, stats, analytics, services métier. |
| 035-05 | Cartographier les 27 constats TASK-034 | TERMINÉ | Tableau complet dans le rapport TASK-035. |
| 035-06 | Définir la navigation cible par domaine | TERMINÉ | 8 groupes fonctionnels, routes canoniques et règles d'alias. |
| 035-07 | Définir la file centrale et les interfaces de traitement | TERMINÉ | File unifiée proposée ; actions toujours confiées aux services métier propriétaires. |
| 035-08 | Définir les sources de vérité et les responsabilités de données | TERMINÉ | Cartographie logo, identité, SEO, accueil, consentement, catalogues, demandes, journaux. |
| 035-09 | Définir les règles d'accès et les critères de tests | TERMINÉ | Matrice de rôles, contrôles serveur, scénarios positifs/négatifs et responsive. |
| 035-10 | Mettre à jour l'architecture et les documents de suivi | TERMINÉ | ARCHITECTURE_TECHNIQUE.md, TASK-034, backlog, CURRENT_TASK, LIVE, APPROVALS et fiche d'instruction des activations. |
| 035-11 | Exécuter les tests applicatifs | NON EXÉCUTÉ — hors périmètre de conception | Aucun code ni test applicatif modifié ; CI PR #219 : run #48354790618 en cours au dernier contrôle. |
| 035-12 | Développer les interfaces cibles | HORS PÉRIMÈTRE DE TASK-035 | Le Lot 1 a reçu une autorisation distincte dans TASK-036 ; les lots 2 à 7 restent non autorisés. |

## 4. Décisions architecturales principales

1. Le Owner Control Center conserve un shell commun et un menu unique organisé par domaines.
2. #/requests devient la file de travail centrale ; chaque décision conserve son endpoint et son service métier propre.
3. #/complaints devient la file officielle des signalements et réclamations ; les doublons d'affichage sont supprimés lors du futur développement.
4. #/trust conserve les justificatifs, le Badge Étoile, la blacklist et les alertes de confiance.
5. Commerce & finances devient un seul groupe de navigation, mais conserve ses écrans, services et données distincts.
6. #/activity et #/audit utilisent une seule vue avec presets ; le journal des connexions reste distinct.
7. #/customize reste l'entrée unique de personnalisation avec ses onglets ; les alias historiques sont conservés.
8. Le service site-header devient le propriétaire cible du logo ; un seul éditeur doit publier platform_logo.
9. homepage-settings reste la source canonique des champs du hero ; home-layout garde la structure des sections.
10. /profil reste la seule page de compte active ; le MFA personnel et la politique MFA administrative restent séparés.
11. Les alertes programmées et les alertes de confiance ne sont jamais fusionnées.
12. ika_commercial_products est la référence commerciale cible ; ika_offers reste compatible tant que le pont legacy est nécessaire.

Les détails, API existantes, tables et réserves sont dans le rapport principal.

## 5. Lots de développement préparés — état des autorisations

| Lot | Objet | Dépendance |
|---|---|---|
| 1 | Paramètres canoniques : logo, consentement, liens d'activation, valeurs par défaut de l'accueil | AUTORISÉ séparément le 09/12/2026 via TASK-036 ; contrats d'écriture, audit et permissions à vérifier |
| 2 | File centrale des demandes : annonceurs, annonces, featured, Premium | Filtrage par délégation et actions métier |
| 3 | Signalements/réclamations et séparation confiance/alertes | Permissions et historiques |
| 4 | Navigation Commerce & finances et compatibilité des catalogues | Références legacy, commandes et prix |
| 5 | Profil, préférences, MFA et routes orphelines | Compatibilité des parcours utilisateurs |
| 6 | Journaux, alias, lectures partagées et invalidation | Confidentialité et isolation |
| 7 | Recette responsive, accessibilité et non-régression | Lots précédents terminés |

La validation documentaire de TASK-035 n'autorisait pas à elle seule le développement. Le propriétaire a ensuite autorisé explicitement le Lot 1 uniquement ; les lots 2 à 7 restent bloqués.

## 6. Contrôles et limites

- Contrôle de cohérence documentaire : effectué par comparaison des fichiers sources et du rapport.
- Tests applicatifs : non exécutés.
- CI : à consulter sur la PR TASK-035 après son ouverture.
- Navigateur/Android : non exécutés.
- Render/Neon/production : non consultés.
- Code applicatif, API, SQL, migrations et données : non modifiés.

## 7. Suite

TASK-035 est validée et sa PR documentaire #219 est fusionnée dans main. Le Lot 1 est exécuté séparément sous TASK-036 et sur une branche dédiée. Les lots 2 à 7 restent non autorisés et exigent chacun une décision explicite du propriétaire.
