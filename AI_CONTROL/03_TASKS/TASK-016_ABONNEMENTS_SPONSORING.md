# TASK-016 — Abonnements agences et sponsoring

## Autorisation
- Développement autorisé par le propriétaire le 2026-12-01 : « Commencez le développement ».
- Priorité confirmée : suspendre la recette visuelle TASK-015 et avancer TASK-016.
- Niveau A pour travaux sans migration ; niveau C explicitement accordé le 2026-12-01 pour créer la migration additive 113 et son rollback uniquement dans la branche dédiée. Production, base réelle, activation commerciale et déploiement exclus. La PR n°101 a ensuite été fusionnée par le propriétaire le 2026-12-01 ; cette fusion n'autorise ni migration réelle ni déploiement.
- La fusion GitHub a été effectuée par le propriétaire le 2026-12-01. Aucune activation commerciale, exécution de migration, modification Neon/Render ou déploiement n'est autorisé.

## Périmètre
1. Avantages des agences (§5.2).
2. États d'abonnement expirant, suspendu, résilié et changement de formule (§5.3).
3. Emplacements du sponsoring (§6.2).
4. Écran client d'achat.

## Décisions métier validées
### Abonnements agences
- Abonnement agence distinct de Premium et de ses mécanismes historiques.
- Trois formules : Standard, Professionnelle, Entreprise ; avantages progressifs.
- Quotas et avantages exacts configurables par le Superadmin.
- Tarifs mensuels indicatifs : 5 000, 15 000 et 30 000 FCFA, modifiables par le Superadmin.
- Durées : 1, 3, 6 et 12 mois ; calcul proportionnel sans remise automatique.
- Notification à J-7 ; grâce de 3 jours ; ensuite état SUSPENDED.
- **Décision confirmée par le propriétaire le 1er décembre 2026 : aucun changement de formule avant l'expiration exacte de la formule en cours.** Le renouvellement de la même formule reste possible ; une formule différente devient commandable dès l'échéance, même pendant les 3 jours de grâce qui suivent. La règle est appliquée côté service à la création, à la validation et à l'activation de la commande.
- À la suspension : avantages désactivés, profil d'agence et annonces conservés. Le renouvellement restaure les avantages.
- Résiliation et remboursement examinés au cas par cas par le Superadmin, avec motif et historique.
- Interface client unifiée : « Mes formules et promotions ».
- Notifications internes, e-mail, SMS et WhatsApp, uniquement via canaux disponibles, configurés et autorisés.
- WhatsApp : réutiliser l'intégration existante si disponible et fonctionnelle ; sinon évaluer l'intégration officielle avant activation.
- Activation commerciale désactivée par défaut.

### Sponsoring
- Un seul emplacement principal par campagne.
- Ciblage : accueil, ville, quartier, catégorie et recommandations.
- Rotation équitable mesurée par égalité du nombre d'impressions ; aucune priorité automatique.
- Tarifs indicatifs modifiables : 3 jours = 1 000 FCFA ; 7 jours = 2 000 FCFA ; 15 jours = 3 500 FCFA ; 30 jours = 5 000 FCFA.
- Aucune campagne diffusée tant que les conditions d'activation ne sont pas réunies et explicitement autorisées.

## Architecture existante à réutiliser
- server/services/orders.js : commandes, prix/conditions figés, transitions et paiements.
- server/services/economy-activators.js : activateurs SPONSORED et SUBSCRIPTIONS.
- ika_profiles.premium_until et ika_premium_grants : Premium historique à préserver, sans le détourner pour l'abonnement agence.
- ika_boost_plans, ika_listings.featured_until et ika_campaigns : mécanismes à auditer et réutiliser sans doublons.
- #/formules : écran client existant à faire évoluer.
- server/services/monetization.js : contrôle commercial fermé par défaut et catalogue.

## Découpage et garde-fous
1. Audit ciblé du schéma, services, routes, permissions, notifications et UI.
2. Construire les règles pures et leurs tests sans modifier le schéma.
3. Migration 113 additive et rollback préparés après accord niveau C ; l'exécution sur une base réelle reste interdite sans autorisation distincte.
4. Implémenter services/API et contrôles serveur après approbation des prérequis de schéma.
5. Réaliser l'interface client et l'administration Superadmin.
6. Tests PostgreSQL isolés, non-régression, permissions négatives, paiements idempotents, expirations, restauration, rotation et responsive.
7. Livrer une PR ; fusion réservée au propriétaire.

## Invariants
- Aucun Premium, certification ou badge vérifié accordé par abonnement agence ou sponsoring.
- Ne pas réutiliser premium_until comme abonnement agence.
- Ne pas dupliquer paiements, commandes, factures, webhooks ou journaux.
- Le prix autoritaire vient du serveur ; le prix est figé à la commande.
- Expiration/suspension ne supprime aucune annonce, profil, commande ni historique.
- Permissions côté serveur, refus par défaut.
- Webhooks signés et idempotents ; aucun service activé avant confirmation fournisseur.
- Aucun jeu de données réel, aucune migration exécutée sur une base réelle, aucune activation commerciale ni déploiement.

## État après fusion — 1er décembre 2026
- PR n°101 fusionnée dans `main` à 22h50 UTC ; commit de fusion `14bc98deb4d5ffbf60d67ef1127e1bb811bdd77d`.
- CI post-fusion : workflow `46763977829` terminé avec succès à 22h53 UTC ; contrôle `test` réussi. `npm run stamp-sw:check` et `npm test` réussis.
- La migration 113 demeure uniquement préparée dans le dépôt ; aucune exécution sur une base réelle.
- Aucune activation commerciale réelle, aucun changement Neon/Render et aucun déploiement confirmés.

## État historique avant fusion
- Branche : feature/task-016-abonnements-sponsoring.
- Étape 1 : cartographie initiale des mécanismes de commandes, activateurs, Premium historique, boost, campagnes, notifications et catalogue existant.
- Étape 2 : règles pures ajoutées dans server/lib/agency-subscriptions.js et tests dans test/agency-subscriptions.test.js. CI du commit de correction 14b5e67 : réussite.
- Étape 3 : migration 113 et rollback ajoutés ; produits AGENCY_* et SPONSOR_CAMPAIGN_* initialisés inactifs ; plans Standard/Professionnelle/Entreprise créés avec avantages configurables vides ; abonnements, périodes, événements et données de rotation sponsoring ajoutés.
- Test d'intégration : test/agency-subscriptions-pg.test.js couvre application, valeurs fermées par défaut, idempotence, rollback protégé puis réapplication ; résultat CI du dernier commit à vérifier.
- Aucune exécution sur base réelle, aucune activation, aucune fusion, aucun déploiement.


## Avancement technique — 1er décembre 2026
- Migration `113_agency_subscriptions_sponsoring.sql` et rollback protégé créés dans la branche. Le journal d'événements est append-only sans bloquer les suppressions de comptes sans historique ; les périodes et événements conservent leurs références.
- Catalogue initial : 3 produits agence et 4 produits de sponsoring, tous inactifs par défaut. Les tarifs restent modifiables dans le catalogue commercial.
- Service agence : achat 1/3/6/12 mois, calcul serveur prix mensuel × mois, renouvellement calendaire, photographie des avantages par période, historique, J-7, grâce de 3 jours, suspension sans suppression de profil/annonces, restauration prudente après remboursement.
- Contrôle des avantages : progression Standard ≤ Professionnelle ≤ Entreprise ; quota `listingCap` raccordé à la limite de publication et figé dans la période achetée.
- Interface : page client « Mes formules et promotions » ; choix de durée en mois ; affichage de l'abonnement ; création/suivi de campagnes liées à une annonce publiée ; écran Superadmin « Formules agences » pour tarif, quota et activation.
- Sponsoring : création de campagne en brouillon, paiement avant examen, démarrage de la durée uniquement à l'approbation Superadmin ; une campagne = un emplacement principal ; rotation par nombre d'impressions, date de dernière diffusion puis identifiant ; compteur incrémenté uniquement pour les 3 campagnes renvoyées ; endpoint sans cache HTTP ; index unique empêchant plusieurs commandes en attente pour une campagne. L'accueil et la page de résultats demandent les campagnes par contexte HOMEPAGE, CITY, NEIGHBORHOOD, CATEGORY ou RECOMMENDATIONS.
- Notifications : interne, email, SMS et WhatsApp selon préférences/consentement ; WhatsApp agence exige `WHATSAPP_TEMPLATE_AGENCY_SUBSCRIPTION` configuré et approuvé.
- Tests ajoutés : migration/idempotence/rollback isolé ; achat agence, prix et transitions ; campagne payée, approbation et rotation. CI complète réussie sur le HEAD `8569f86` (workflow 1518) : `npm run stamp-sw:check` et `npm test` réussis. Workflow 1520 sur la mise à jour documentaire suivante en cours.
- Restent à faire : lire la CI finale ; finaliser les vues d'emplacements ville/quartier/catégorie/recommandations dans les pages correspondantes ; contrôle responsive navigateur ; tests de remboursement/renouvellement avancés ; mise à jour des documents de recette.
- Limites inchangées : aucune migration exécutée sur une base réelle ; aucun accès/changement Neon ou Render ; aucune activation commerciale réelle ; aucune fusion dans `main` ; aucun déploiement.

### Décision complémentaire confirmée par le propriétaire — 1er décembre 2026
- Changement de formule (montée ou baisse) strictement interdit avant l'échéance contractuelle exacte. Aucun changement immédiat, prorata ni dérogation Superadmin.
- Dès que l'échéance est atteinte, une autre formule peut être commandée ; la période de grâce de 3 jours commence après l'expiration et ne prolonge pas le blocage.
- Le renouvellement de la même formule reste possible pendant la période en cours selon les règles existantes ; il prend effet à la suite de la période déjà payée.
- Le contrôle est appliqué côté service lors de la création de commande, de la validation et de l'activation, afin d'éviter le contournement par une commande créée ou payée avant l'échéance.
- Message utilisateur avant échéance : « Le changement de formule est interdit jusqu'à l'expiration de votre abonnement actuel. »
- Tests : règle unitaire sur l'échéance exacte ; test PostgreSQL refusant une commande Entreprise pendant Standard actif puis l'autorisant dès l'expiration, même pendant la grâce.
