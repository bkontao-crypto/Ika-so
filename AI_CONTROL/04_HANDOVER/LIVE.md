# Carte de relais

- Statut : TASK-016 prioritaire et en cours sur la branche dédiée `feature/task-016-abonnements-sponsoring`, PR brouillon n°101.
- TASK-015 : recette visuelle mise en pause à la demande du propriétaire ; code fusionné, CI historique réussie, validation navigateur encore à faire.
- Autorisation : niveau C reçu le 2026-12-01 pour créer migration 113 + rollback uniquement dans la branche TASK-016. Aucune exécution en base réelle, aucune activation commerciale réelle, aucune fusion, aucun déploiement.
- Fait : migration 113 additive + rollback protégé ; règles pures ; service agence et commandes en mois ; activation séparée du Premium historique ; périodes et événements ; quota d'annonces figé ; alertes J-7/grâce/suspension.
- Interface : page client « Mes formules et promotions » avec choix de durée et suivi ; écran Superadmin « Formules agences » pour configurer tarif, quota progressif et disponibilité.
- Sponsoring : création de campagne liée à une annonce publiée ; commande dédiée ; paiement avant validation ; début de durée à l'approbation Superadmin ; rotation équitable par impressions ; compteur des trois campagnes effectivement renvoyées ; endpoint non mis en cache ; index unique pour une seule commande en attente par campagne. L'accueil et les résultats appellent les emplacements HOMEPAGE, CITY, NEIGHBORHOOD, CATEGORY et RECOMMENDATIONS selon les filtres.
- Notifications : canaux internes/email/SMS ; WhatsApp uniquement avec modèle Meta dédié configuré et consentement utilisateur.
- Produits initiaux : Standard 5 000, Professionnelle 15 000, Entreprise 30 000 FCFA/mois ; sponsoring 3/7/15/30 jours à 1 000/2 000/3 500/5 000 FCFA. Tous inactifs par défaut.
- CI : workflow 1518 réussi sur HEAD `8569f86` : `stamp-sw:check` et `npm test` réussis ; workflow 1520 en cours sur la mise à jour documentaire. Les workflows précédents ont permis de corriger l'apostrophe SQL, les effets de bord du trigger d'audit, la chronologie des tests et la marque codée en dur.
- Décision propriétaire : aucun changement de formule avant l'échéance contractuelle exacte ; un autre plan devient commandable dès l'expiration, même pendant la grâce ; renouvellement de la même formule possible avant l'échéance. Garde appliquée à la création, validation et activation ; tests unitaires et PostgreSQL mis à jour.
- Aucun changement Neon/Render, aucune migration exécutée sur une base réelle, aucune activation commerciale réelle, aucune fusion et aucun déploiement.
- Prochaine action : lire la CI du HEAD courant ; corriger les derniers écarts ; terminer l'affichage des placements contextuels et la recette navigateur.
