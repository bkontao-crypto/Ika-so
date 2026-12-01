# Carte de relais

- Statut : TASK-016 fusionnée dans `main` ; recette fonctionnelle et validation de livraison à poursuivre.
- Dernière intégration : PR n°101 fusionnée le 2026-12-01 à 22h50 UTC ; commit `14bc98deb4d5ffbf60d67ef1127e1bb811bdd77d`.
- CI post-fusion : workflow `46763977829` réussi à 22h53 UTC ; `stamp-sw:check` et `npm test` réussis.
- TASK-015 : recette visuelle mise en pause à la demande du propriétaire.
- Fait dans TASK-016 : migration 113 additive + rollback protégé ; règles et service agence ; achats 1/3/6/12 mois ; périodes et événements ; J-7/grâce/suspension ; quota d'annonces figé ; changement de formule interdit avant échéance exacte ; page client « Mes formules et promotions » ; écran Superadmin « Formules agences » ; campagnes sponsoring et placements contextuels ; rotation équitable par impressions.
- Produits initiaux : Standard 5 000, Professionnelle 15 000, Entreprise 30 000 FCFA/mois ; sponsoring 3/7/15/30 jours à 1 000/2 000/3 500/5 000 FCFA. Tous inactifs par défaut.
- Notifications : canaux internes/email/SMS selon configuration et préférences ; WhatsApp agence uniquement avec modèle Meta dédié approuvé et consentement.
- Décision propriétaire : aucun changement de formule avant l'échéance contractuelle exacte ; un autre plan devient commandable dès l'expiration, même pendant la grâce ; renouvellement de la même formule possible avant l'échéance.
- Non vérifié : recette navigateur/Android, rendu responsive, parcours de remboursement/résiliation avancés, téléversement du visuel/lien externe selon le périmètre attendu.
- Limites : migration 113 non exécutée sur une base réelle ; aucune activation commerciale ; aucun changement Neon/Render ; aucun déploiement de production vérifié.
- Prochaine action : recette fonctionnelle et visuelle sur environnement contrôlé ; consigner les anomalies et les corrections avant toute mise en production.
- Garde-fous : pas de migration réelle, activation commerciale, changement Neon/Render ou déploiement sans autorisation distincte du propriétaire.
