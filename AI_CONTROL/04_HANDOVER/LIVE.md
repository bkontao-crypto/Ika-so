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
- Décision propriétaire : sponsoring option B — gel de la durée pendant la pause, prolongation de ends_at à la reprise.
- Correction du gel de durée fusionnée par PR n°113 dans `main` (commit `22247ae2a438989dc93d66c4ae1d2386c26f370d`). Migration additive 115 ; CI sur le HEAD `fbcae40757b3d849ee80808813207236d205e3eb` réussie (workflow 46800331181) : `npm ci`, `stamp-sw:check`, `npm test`.
- Les campagnes payées déjà PAUSED avant la migration et sans `pause_started_at` restent bloquées à la reprise pour examen manuel ; aucun historique n'est inventé.
- Migration 115 non exécutée en production ; aucune activation commerciale, modification Neon/Render ou déploiement effectué ou vérifié.
- Garde-fous : pas de migration réelle, activation commerciale, changement Neon/Render ou déploiement sans autorisation distincte du propriétaire. Pas de fusion de PR sans approbation explicite.

- Décision complémentaire propriétaire (2026-12-02) : option A pour une annonce liée devenue indisponible ; pause automatique et gel du temps en cas d'expiration, reprise après renouvellement si l'annonce est de nouveau publiable ; masquage/modération soumis à validation Superadmin. L'option B demeure la règle des pauses manuelles.
- Correction préparée dans `fix/task-016-pause-campaign-on-listing-expiry-v2` : migration additive 116, scheduler, journal des transitions, contrôles Superadmin et tests PostgreSQL. CI en attente ; migration non exécutée en production.
