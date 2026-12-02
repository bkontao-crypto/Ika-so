# Tâche en cours

- Statut : Phase 0 — audit initial actualisé ; diagnostic préparé sur la branche documentaire dédiée. Aucune correction applicative ni migration structurelle engagée.
- Base auditée : `main`, commit `d82556bf11af1bc10626335d8d43328f0b8ad6fa` (02/12/2026, 06:24:20 UTC).
- Rapport : `AI_CONTROL/08_REPORTS/2026-12-02_AUDIT_INITIAL_ACTUALISE.md`.
- CI du commit audité : workflow `46824376638`, job `143265694082`, PostgreSQL 16 ; `npm ci`, `npm run stamp-sw:check`, `npm test` réussis ; 846 tests passés, 0 échec, 0 ignoré.
- PR #118 (TASK-019) est fusionnée le 02/12/2026 à 04:30:53 UTC ; commit de fusion `89e2ef333f0a6f2852ea23677d97b3a22da84199`. Les décisions Client/Propriétaire/Agence fixes et Mali +223 sont présentes dans le code et les documents, mais la recette réelle reste à faire.
- PR #121, #122, #123 et #124 sont également fusionnées ; voir le rapport Phase 0 pour les dates et contrôles.
- Le suivi historique `Important/SUIVI.md` n'avait pas été actualisé depuis le 21/11/2026 ; il est signalé comme écart documentaire et conservé avec son historique.
- Contrôle complémentaire des permissions effectué : migrations 025/065 et test permissions-db.test.js confirment la concordance code/base ; les services de personnalisation du site et de gestion des formulaires contrôlent contenu.gerer ; l'octroi individuel est protégé par permissions.grant et journalisé. Inventaire statique de server/routes/index.js : 215 routes /staff/* (94 GET, 90 POST, 29 PUT, 2 DELETE). 59 ont un OwnerGate/OwnerModule inline, 3 une garde permission/staff inline, 110 délèguent au service après requireUser, 43 handlers multilignes restent à lire dans leur bloc complet. Les contrôles sensibles de sauvegarde, paramètres globaux, journal de sécurité et offres ont des gardes service identifiées ; la matrice exhaustive reste à terminer.
- TASK-019 : le choix Client/Propriétaire/Agence n'est pas transmis à /auth/register ni persisté dans un champ account_type. Il est transformé en display_role au moment de /me/otp ; account-category.js déduit AGENCY/PRO_OWNER de ce libellé indépendamment de l'approbation annonceur. Le rapport décrit le risque de confusion entre intention déclarée et statut professionnel vérifié.
- Risque Superadmin confirmé dans le code : un ancien compte SUPERADMIN sans emplacement peut conserver ses droits, car les gardes vérifient staff_role et non superadmin_slot. Le test actuel ne couvre pas ce cas. Aucune donnée réelle n'a été consultée.
- Risque MFA confirmé : sans MFA_ENCRYPTION_KEY, staffGate n'applique pas l'obligation. Configuration production non vérifiée.
- Sauvegarde/restauration : scripts présents ; restore-check.sh ne valide pas l'identité du serveur jetable avant création/suppression de la base et ne vérifie pas les volumes de données métier. Aucun script n'a été exécuté.
- Limites : aucune lecture de base de production, aucune lecture/modification Render/Neon, aucun SMS ou paiement réel, aucun déploiement.
- Garde-fous : pas de fusion, déploiement, migration réelle, changement de paramètres ou activation commerciale sans autorisation distincte.
- Prochaine étape : présenter le diagnostic au propriétaire et attendre la validation explicite de la Phase 1 avant tout changement structurel.
