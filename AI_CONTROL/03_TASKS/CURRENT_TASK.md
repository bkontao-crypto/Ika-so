# Tâche en cours

- Statut : TASK-016 — intégrée dans `main` ; recette fonctionnelle et vérification de livraison en cours. TASK-015 reste en pause à la demande du propriétaire.
- Dernière intégration : PR n°101 fusionnée le 2026-12-01 à 22h50 UTC ; commit `14bc98deb4d5ffbf60d67ef1127e1bb811bdd77d`.
- CI post-fusion : workflow GitHub Actions `46763977829` réussi à 22h53 UTC ; contrôle `test` terminé avec succès, incluant `npm run stamp-sw:check` et `npm test`.
- Périmètre intégré : migration additive 113 + rollback, service/API abonnements agences, règles de changement de formule, campagnes et placements sponsoring, écran client « Mes formules et promotions », écran Superadmin de configuration.
- Décision propriétaire : aucun changement de formule avant l'expiration contractuelle exacte ; autre formule commandable dès l'expiration, y compris pendant la grâce ; renouvellement de la formule identique autorisé.
- Diagnostic de configuration déclaré par le propriétaire : monétisation générale désactivée ; module Abonnements désactivé ; catégorie Agence désactivée ; pays Mali désactivé ; formules Standard, Professionnelle et Entreprise désactivées. Le compte Agence affiche « Aucune formule payante n'est proposée à votre compte pour le moment ». Détails : `AI_CONTROL/03_TASKS/TASK-016_DIAGNOSTIC_CONFIG_AGENCE.md`.
- Audit technique en lecture seule réalisé le 2026-12-02 : contrôles serveur des catégories, pays, modules, produits, commandes et paiements documentés dans `AI_CONTROL/03_TASKS/TASK-016_AUDIT_TECHNIQUE_ABONNEMENTS.md`. Aucun contournement n'a été démontré par l'analyse statique.
- Améliorations de tests proposées : refus API Agence pour chaque verrou fermé ; fermeture d'un verrou entre création et paiement ; parcours webhook de test signé ; compte non-agence et rôle inattendu.
- Les réglages de production ont été observés sans modification. Ils expliquent l'absence d'offres à l'écran ; ils ne prouvent pas une anomalie du code ou de l'API.
- Limites : migration 113 non exécutée sur une base réelle ; activation commerciale toujours fermée ; aucun changement Neon/Render ; aucun déploiement de production vérifié ; recette navigateur complète restante.
- Décision propriétaire du 2026-12-02 pour le sponsoring : option B, le temps contractuel est gelé pendant la pause et la durée de pause est ajoutée à ends_at lors de la reprise.
- Correction préparée sur la branche dédiée fix/task-016-sponsoring-pause-freeze : suivi du début et du cumul des pauses, reprise transactionnelle, dates contractuelles verrouillées dans l'édition administrative, tests PostgreSQL ajoutés et migration additive 115. Les campagnes déjà en pause avant la migration sans horodatage exploitable doivent être revues manuellement ; aucune date historique n'est inventée.
- Aucune migration réelle, activation commerciale, modification Neon/Render ou déploiement.
- Garde-fous : ne pas exécuter de migration réelle, activer commercialement les produits, modifier Neon/Render ou déployer sans autorisation distincte du propriétaire. Aucune fusion de PR sans approbation explicite.
