# Tâche en cours

- Statut : TASK-016 — intégrée dans `main` ; recette fonctionnelle et vérification de livraison en cours. TASK-015 reste en pause à la demande du propriétaire.
- Dernière intégration : PR n°101 fusionnée le 2026-12-01 à 22h50 UTC ; commit `14bc98deb4d5ffbf60d67ef1127e1bb811bdd77d`.
- CI post-fusion : workflow GitHub Actions `46763977829` réussi à 22h53 UTC ; contrôle `test` terminé avec succès, incluant `npm run stamp-sw:check` et `npm test`.
- Périmètre intégré : migration additive 113 + rollback, service/API abonnements agences, règles de changement de formule, campagnes et placements sponsoring, écran client « Mes formules et promotions », écran Superadmin de configuration.
- Décision propriétaire : aucun changement de formule avant l'expiration contractuelle exacte ; autre formule commandable dès l'expiration, y compris pendant la grâce ; renouvellement de la formule identique autorisé.
- Diagnostic de configuration déclaré par le propriétaire le 2026-12-01 : monétisation générale désactivée ; module Abonnements désactivé ; catégorie Agence désactivée ; pays Mali désactivé ; formules Standard, Professionnelle et Entreprise désactivées. Le compte Agence affiche « Aucune formule payante n'est proposée à votre compte pour le moment ». Détails : `AI_CONTROL/03_TASKS/TASK-016_DIAGNOSTIC_CONFIG_AGENCE.md`.
- Audit technique en lecture seule réalisé le 2026-12-02 : les contrôles serveur des formules, catégories, pays, produits, commandes et paiements sont documentés dans `AI_CONTROL/03_TASKS/TASK-016_AUDIT_TECHNIQUE_ABONNEMENTS.md`. Aucun contournement n'a été démontré par l'analyse statique.
- Améliorations de tests proposées : refus spécifiques à l'API Agence pour chaque verrou fermé ; fermeture d'un verrou entre création et paiement ; parcours webhook de test signé ; compte non-agence et rôle inattendu.
- Les réglages de production ont été observés sans modification. Ils expliquent l'absence d'offres à l'écran ; ils ne prouvent pas une anomalie du code ou de l'API.
- Limites : migration 113 non exécutée sur une base réelle ; activation commerciale toujours fermée ; aucun changement Neon/Render ; aucun déploiement de production vérifié ; recette navigateur complète restante.
- Prochaine action proposée : renforcer les tests négatifs et le parcours de paiement agence sur une branche dédiée, puis recette Android et bureau sur environnement contrôlé.
- Garde-fous : ne pas exécuter de migration réelle, activer commercialement les produits, modifier Neon/Render ou déployer sans autorisation distincte du propriétaire. Aucune fusion de PR sans approbation explicite.
