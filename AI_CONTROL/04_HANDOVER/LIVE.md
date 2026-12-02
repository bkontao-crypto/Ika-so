# Carte de relais

- Statut : Phase 0 — audit initial actualisé, documentation seulement ; aucune modification du code applicatif.
- Base auditée : commit `d82556bf11af1bc10626335d8d43328f0b8ad6fa` sur `main`, le 02/12/2026 à 06:24:20 UTC.
- Rapport détaillé : `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md`.
- CI de la base auditée : workflow `46824376638`, job `143265694082`, PostgreSQL 16 ; `npm ci`, `stamp-sw:check`, `npm test`) réussis ; 846 pass, 0 fail, 0 skipped.
- PR #118 (TASK-019) fusionnée à 04:30:53 UTC ; commit de fusion `89e2ef333f0a6f2852ea23677d97b3a22da84199`. PR #121, #122, #123 et #124 également fusionnées.
- Inventaire GitHub : 1 033 chemins suivis, 420 fichiers JS, 220 fichiers SQL, 116 migrations, 158 fichiers de tests.
- Écarts principaux : suivi général `Important/SUIVI.md` ancien ; cartographie et audit initial historiques à actualiser ; contrôle complet des permissions et des routes staff à finir ; deux slots Superadmin à confronter aux données réelles ; MFA, consentement analytique et données collectées à vérifier ; sauvegarde/restauration et recette réelle non prouvées.
- Aucune base de production consultée. Le statut réel des migrations appliquées, les paramètres Render/Neon, les SMS, paiements et déploiements restent non vérifiés.
- Aucun merge, déploiement, migration de production, changement Render/Neon ou activation commerciale effectués par cette étape.
- Étape suivante soumise à validation : Phase 1 — conception et spécification Superadmin, documents uniquement.
