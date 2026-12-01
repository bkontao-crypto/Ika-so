# TASK-016 — Abonnements agences et sponsoring

## Autorisation
- Développement autorisé par le propriétaire le 2026-12-01 : « Commencez le développement ».
- Priorité confirmée : suspendre la recette visuelle TASK-015 et avancer TASK-016.
- Niveau A pour travaux sans migration ; niveau C obligatoire pour toute migration, dépendance, production ou fusion.
- Aucune fusion, activation commerciale, exécution de migration, modification Neon/Render ou déploiement n'est autorisé par cette demande.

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
3. Préparer séparément toute migration additive et son rollback. Niveau C : attendre une autorisation distincte avant d'écrire ou d'exécuter une migration.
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
- Aucun jeu de données réel, activation commerciale, migration réelle ni déploiement.

## État
- Branche : feature/task-016-abonnements-sponsoring.
- Étape 1 : cartographie initiale des mécanismes de commandes, activateurs, Premium historique, boost, campagnes, notifications et catalogue existant.
- Étape 2 : règles pures ajoutées dans server/lib/agency-subscriptions.js et tests dans test/agency-subscriptions.test.js ; exécution locale non faite, CI en attente.
- Aucune migration créée ; dernière migration connue 112 ; numéro suivant à confirmer dans migrations/ et toutes les branches/PR avant toute proposition.
