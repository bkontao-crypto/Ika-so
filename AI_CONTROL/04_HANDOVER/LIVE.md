# Carte de relais

- Statut : TASK-016 fusionnée dans `main` ; recette fonctionnelle et validation de livraison à poursuivre.
- Dernière intégration : PR n°101 fusionnée le 2026-12-01 à 22h50 UTC ; commit `14bc98deb4d5ffbf60d67ef1127e1bb811bdd77d`.
- CI post-fusion : workflow `46763977829` réussi à 22h53 UTC ; `stamp-sw:check` et `npm test` réussis.
- TASK-015 : recette visuelle mise en pause à la demande du propriétaire.
- Fait dans TASK-016 : migration 113 additive + rollback protégé ; règles et service agence ; achats 1/3/6/12 mois ; périodes et événements ; J-7/grâce/suspension ; quota d'annonces figé ; changement de formule interdit avant échéance exacte ; page client « Mes formules et promotions » ; écran Superadmin « Formules agences » ; campagnes sponsoring et placements contextuels ; rotation équitable par impressions.
- Produits initiaux : Standard 5 000, Professionnelle 15 000, Entreprise 30 000 FCFA/mois ; sponsoring 3/7/15/30 jours à 1 000/2 000/3 500/5 000 FCFA. Tous inactifs par défaut.
- Notifications : canaux internes/email/SMS selon configuration et préférences ; WhatsApp agence uniquement avec modèle Meta dédié approuvé et consentement.
- Décision propriétaire : aucun changement de formule avant l'échéance contractuelle exacte ; un autre plan devient commandable dès l'expiration, même pendant la grâce ; renouvellement de la même formule possible avant l'échéance.
- Diagnostic de configuration communiqué par le propriétaire : monétisation générale OFF ; module Abonnements OFF ; catégorie Agence OFF ; pays Mali OFF ; trois formules agence OFF. Le compte Agence affiche « Aucune formule payante n'est proposée à votre compte pour le moment ». Voir `AI_CONTROL/03_TASKS/TASK-016_DIAGNOSTIC_CONFIG_AGENCE.md`.
- Audit technique en lecture seule réalisé le 2026-12-02 : `availablePlans` filtre les formules côté serveur ; le Monetization Manager re-lit les interrupteurs à chaque contrôle ; la création de commande et le paiement recontrôlent l'éligibilité. Rapport : `AI_CONTROL/03_TASKS/TASK-016_AUDIT_TECHNIQUE_ABONNEMENTS.md`.
- Couverture existante : règles pures, test PostgreSQL générique de monétisation, schéma/rollback TASK-016 et scénario PostgreSQL positif d'achat agence/cycle de vie/sponsoring.
- Améliorations proposées : tests négatifs API Agence pour chaque verrou fermé ; fermeture d'un verrou entre commande et paiement ; webhook de test signé ; compte non-agence/rôle inattendu.
- Constat de production : réglages communiqués par le propriétaire ; aucune lecture directe de la base réelle, aucun réglage modifié. Les blocages observés expliquent l'absence d'offres sans prouver un défaut logiciel.
- Non vérifié : migration 113 en base réelle, recette navigateur/Android complète, responsive, remboursements/résiliations avancés, téléversement du visuel/lien externe selon le périmètre attendu, paiement fournisseur réel.
- Limites : migration 113 non exécutée sur une base réelle ; aucune activation commerciale ; aucun changement Neon/Render ; aucun déploiement de production vérifié.
- Audit technique sponsoring en lecture seule réalisé le 2026-12-02 : rapport `AI_CONTROL/03_TASKS/TASK-016_AUDIT_TECHNIQUE_SPONSORING.md`. Le service permet visuel+lien mais l'UI ne propose que l'annonce liée ; annonce expirée non bloquée à la création/commande ; période payée continue si annonce masquée/expirée ; endpoint public incrémente sans limitation/déduplication visible ; dates d'une campagne payée modifiables par l'administration ; pause/reprise et statut d'expiration à clarifier ; tests spécifiques webhook/placements/remboursement à compléter.
- Audit statique uniquement ; aucun test exécuté dans cette session, aucune modification métier ou production.
- Garde-fous : pas de migration réelle, activation commerciale, changement Neon/Render ou déploiement sans autorisation distincte du propriétaire. Pas de fusion de PR sans approbation explicite.
