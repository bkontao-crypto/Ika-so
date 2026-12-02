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
- Correction du gel de durée fusionnée par PR n°113 dans `main` (commit `22247ae2a438989dc93d66c4ae1d2386c26f370d`). Migration additive 115 ; CI du HEAD `fbcae40757b3d849ee80808813207236d205e3eb` réussie : `npm ci`, `npm run stamp-sw:check` et `npm test` (workflow 46800331181, job 143184812309). Les campagnes déjà en pause avant la migration sans horodatage exploitable restent à examiner manuellement ; aucune date historique n'est inventée.
- Migration 115 non exécutée en production ; activation commerciale, modifications Neon/Render et déploiement non effectués ou non vérifiés.
- Garde-fous : aucune migration réelle, activation commerciale, modification Neon/Render ou déploiement sans autorisation distincte du propriétaire. La PR n°113 est fusionnée ; les autres intégrations restent soumises à approbation explicite.

feat/task-019-registration-polish

## Reprise active — TASK-019 (02/12/2026)
- Tâche active : finalisation progressive de l'interface connexion/inscription sur la branche feat/task-019-registration-polish, PR brouillon #118.
- Décisions propriétaire : types de comptes fixes en V1 (Client, Propriétaire, Agence) ; pays d'inscription limité au Mali (+223). Aucun catalogue de types administrable par le Superadmin et aucun autre pays activé.
- La branche conserve l'authentification multi-identifiant, l'OTP SMS réel, MFA, Google, parrainage, navigation next et consentement essentiel. Les catégories facultatives ne sont pas acceptées par défaut.
- Correction de l'empreinte Service Worker : commit 641fcf67e19ebc21b73dac34b3e7d3a454012001. Documentation des décisions : commit fdc11cb047d8bc3e02c885dc245c8ba93d919ab3.
- Dernière CI connue avant correction : échec à stamp-sw:check ; npm test ignoré. CI après correction et documentation à vérifier avant de déclarer les tests réussis.
- Restant : ajouter/compléter tests de contrat du formulaire (types fixes et rejet des numéros non maliens), vérifier la normalisation et les limites OTP côté serveur, contrôler le parcours de récupération sans e-mail, exécuter la suite complète CI, puis recette navigateur mobile/ordinateur clair/sombre.
- Aucun merge vers main, aucun déploiement, aucune migration de production, aucun changement Render/Neon, aucune activation commerciale.

- Décision complémentaire du propriétaire du 2026-12-02 — option A pour l'indisponibilité de l'annonce liée : expiration = pause automatique et gel du temps payé, reprise après renouvellement si l'annonce redevient publiée/visible/non expirée ; masquage ou suspension de modération = pause jusqu'à validation Superadmin. La règle option B déjà retenue pour les pauses manuelles reste inchangée.
- Correction préparée dans `fix/task-016-pause-campaign-on-listing-expiry-v2` : migration additive 116, réconciliation périodique, reprise automatique après renouvellement, validation Superadmin pour les cas de modération, tests PostgreSQL. CI en attente ; migration 116 non exécutée en production.
 main
