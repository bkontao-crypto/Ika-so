# TASK-036 — Développement du Lot 1 : paramètres canoniques

- Date d'ouverture : 09/12/2026.
- Propriétaire : IKA SÔ.
- Référence : TASK-035 validée par le propriétaire le 09/12/2026.
- Autorisation exacte : « Je valide TASK-035 et j'autorise le Lot 1 de développement uniquement, dans les limites définies dans sa fiche. »
- Base : main, commit `3faab63a6498f4059dbb956ade9a6a1b8cce95c9` (fusion documentaire TASK-035).
- Branche dédiée : `feat/task-036-lot1-parametres-canoniques-2026-12-09`.
- Statut : LOT 1 FUSIONNÉ — PR #220 fusionnée par le propriétaire le 09/12/2026 à 19:43:47 UTC ; commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`. CI code/test #48381018358 réussie sur le HEAD `4b4161c8b4d5b2c2ff3861078604d767d5d621b7`.
- Niveau : développement applicatif réversible, sans migration ni modification de données.
- PR : https://github.com/bkontao-crypto/Ika-so/pull/220 (fusionnée par le propriétaire ; aucun déploiement effectué par cette tâche).

## 1. Objectif

Exécuter exclusivement le Lot 1 défini dans TASK-035 : unifier les paramètres canoniques et leurs surfaces d'écriture, corriger les renvois d'activation, et aligner les valeurs de repli de l'accueil.

## 2. Périmètre autorisé

1. Logo :
   - un seul éditeur d'écriture dans Personnalisation > Logo ;
   - le service `site-header` est le propriétaire unique de la publication de `platform_logo` ;
   - l'onglet En-tête affiche le logo en lecture seule et renvoie vers l'éditeur canonique ;
   - la route historique `PUT /staff/owner/logo` est conservée comme compatibilité et délègue au service canonique ;
   - le chemin d'écriture concurrent dans `stats.saveLogo` est supprimé.
2. Consentement analytique :
   - conserver une seule commande active dans la page `/profil` ;
   - clarifier son libellé sans confondre ce choix avec les préférences cookies/services externes ;
   - préserver le refus et l'anonymisation des événements historiques.
3. Activations :
   - Paiement en ligne renvoie vers `#/payment-settings` ;
   - Badge Étoile renvoie vers `#/star-settings` ;
   - les autres destinations métier restent inchangées.
4. Accueil :
   - créer un module commun de valeurs par défaut ;
   - le service serveur et le repli du site public utilisent la même source ;
   - préserver le texte public existant « Trouvez le lieu où commence votre histoire. ».
5. Identité et SEO :
   - libeller clairement le nom de marque et le titre SEO comme deux champs distincts.

## 3. Exclusions impératives

- Lots 2 à 7 de TASK-035.
- Refonte globale du Owner Control Center ou de la navigation.
- SQL, migrations, schéma, données, suppression de fichiers ou historiques.
- Modifications de tarifs, règles commerciales, paiements, commissions ou activation commerciale.
- Secrets, fournisseurs externes, appels réels, Render, Neon ou production.
- Fusion dans `main`, déploiement, rollback ou changement de configuration d'hébergement.
- Réactivation de `compte-unifie.js` ou création de routes orphelines.

Toute extension du périmètre exige une nouvelle décision du propriétaire.

## 4. Fichiers ciblés

- `public/js/shared/homepage-defaults.js` (nouveau).
- `public/js/pages/home-sections.js`.
- `public/js/pages/home.js` (ancien repli conservé mais aligné).
- `public/js/pages/mon-profil.js`.
- `public/sw.js` (préchargement du module commun et empreinte).
- `public/js/owner/v-customize.js`.
- `public/js/owner/v-header.js`.
- `public/js/owner/v-modules.js`.
- `server/services/homepage-settings.js`.
- `server/services/site-header.js`.
- `server/services/stats.js`.
- `server/services/activations.js`.
- `server/lib/capabilities.js`.
- `server/routes/index.js`.
- `test/entete-personnalisable.test.js`.
- `test/centre-activations.test.js`.
- `test/staff-routes-guard.test.js`.
- `test/task-036-canonical-settings.test.js`.

Les autres fichiers ne peuvent être modifiés que pour maintenir la fiche de tâche, le backlog et les relais de suivi.

## 5. Critères d'acceptation

- [x] Un seul écran de l'Owner écrit le logo ; aperçu En-tête non modifiable.
- [x] La route historique de logo délègue au même service canonique.
- [x] Une publication du logo met à jour le site et l'en-tête, efface l'état en attente et journalise l'action.
- [x] Le contrôle analytique actif reste unique dans `/profil` ; le refus conserve l'anonymisation historique.
- [x] Les liens Paiement en ligne et Badge Étoile pointent vers les écrans de réglage réels.
- [x] Les valeurs par défaut du serveur et du client proviennent de la même constante.
- [x] Le nom de marque et le titre SEO sont explicitement distingués.
- [x] Tests ciblés et suite CI réussis ; aucun test ignoré non expliqué.
- [x] Diff relu ; aucun fichier hors périmètre ni changement de schéma/donnée.
- [x] PR livrée sans fusion ni déploiement.

## 6. État d'exécution

Les modifications du Lot 1 sont terminées et la PR #220 a été fusionnée par le propriétaire dans main le 09/12/2026 à 19:43:47 UTC (commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`). CI #48381018358 réussie sur le HEAD code/test `4b4161c8b4d5b2c2ff3861078604d767d5d621b7` : `npm ci`, `npm run stamp-sw:check` et `npm test` réussis. Les tests automatisés ne constituent pas une recette navigateur ou production ; aucun fonctionnement en production n'est revendiqué.

## 7. Suite

Lot 1 livré et fusionné par le propriétaire via PR #220. La suite de l'architecture est maintenant suivie sous TASK-037 : Lot 2 autorisé séparément le 09/12/2026 ; les lots 3 à 7 restent non autorisés.
