# Carte de relais

- Statut : Phase 0 — audit initial actualisé, documentation seulement ; aucune modification du code applicatif.
- Base auditée : commit `d82556bf11af1bc10626335d8d43328f0b8ad6fa` sur `main`, le 02/12/2026 à 06:24:20 UTC.
- Rapport détaillé : `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md`.
- CI de la base auditée : workflow `46824376638`, job `143265694082`, PostgreSQL 16 ; `npm ci`, `stamp-sw:check`, `npm test` réussis ; 846 pass, 0 fail, 0 skipped.
- PR #118 (TASK-019) fusionnée à 04:30:53 UTC ; commit de fusion `89e2ef333f0a6f2852ea23677d97b3a22da84199`. PR #121, #122, #123 et #124 également fusionnées.
- Inventaire GitHub : 1 033 chemins suivis, 420 fichiers JS, 220 fichiers SQL, 116 migrations, 158 fichiers de tests.
- Écarts principaux : contrôle exhaustif des routes /staff/* à finir ; un ancien SUPERADMIN sans emplacement peut conserver les droits selon les gardes actuelles ; la porte MFA est contournée si MFA_ENCRYPTION_KEY manque ; restore-check.sh ne vérifie pas techniquement l'identité de la cible jetable ni les volumes de données restaurées ; le choix Client/Propriétaire/Agence n'est pas stocké dans un champ account_type et peut être confondu avec la catégorie commerciale dérivée de display_role ; consentement analytique et données collectées à rapprocher des exigences.
- Aucune base de production consultée. Le statut réel des migrations appliquées, les paramètres Render/Neon, les SMS, paiements et déploiements restent non vérifiés.
- Aucun merge, déploiement, migration de production, changement Render/Neon ou activation commerciale effectués par cette étape.
- Inventaire de server/routes/index.js : 215 routes /staff/* (94 GET, 90 POST, 29 PUT, 2 DELETE) ; 69 OwnerGate/OwnerModule, 7 requireStaff, 1 requirePermission, 138 routes où la garde doit être vérifiée dans le service ; 46 blocs multilignes. Cartographie actualisée ajoutée dans docs/etape-0/CARTOGRAPHIE_ROUTES_STAFF_ACTUALISEE_2026-12-02.md. Contrôles de services sensibles identifiés ; revue des 138 délégations encore en cours.
- Travail en cours : TASK-020 / Phase 0 approfondie sur la branche audit/phase-0-actualise-2026-12-02, PR #125 en brouillon. CI run 46830646264 terminée avec succès sur commit documentaire `714c621f` (npm ci, stamp-sw:check, npm test). Les commits documentaires plus récents n'avaient pas encore de run associé au dernier contrôle. Le suivi CURRENT_TASK.md et le rapport détaillent les constats.
- Étape suivante : terminer la matrice des routes, la revue des tests de non-autorisation, l'analyse de la logique Superadmin et des scripts de continuité. Présenter ensuite le diagnostic complet ; la Phase 1 et tout changement structurel restent soumis à validation explicite.
