# Relais — 09/12/2026 — ROADMAP-PHASE0 (état des lieux de la feuille de route d'exécution)

- Autorisation du propriétaire (09/12/2026) : créer la branche `audit/roadmap-phase0-2026-12-09`, y écrire le rapport Phase 0 et mettre à jour LIVE et CURRENT_TASK. Rien d'autre.
- Fait : rapport `AI_CONTROL/08_REPORTS/2026-12-09_ROADMAP_PHASE0_ETAT_DES_LIEUX.md` (tableau des anomalies avec statuts PASS/FIXED/ISSUE/NOT TESTED/BLOCKED).
- Constat : l'audit du 02/12 et ses annexes couvrent déjà une grande partie de la Phase 1 ; les corrections P0 sont sur `main`. Les lots Phase 2 (catégories, surfaces), Phase 3 (mentions légales, APK, carte), Phase 4 et Phase 7 restent NOT TESTED.
- `/mentions-legales` : la route existe ; 404 si le réglage `site.mentions` est vide (cause probable, valeur de production non lue).
- Tests : AUCUN exécuté (pas d'exécution possible depuis le chat). Aucun serveur, migration, base, Render, Neon ou production touché.
- CONTACT-PUBLIC-001 (branche `fix/contact-cta-coordonnees-admin`, commit `83525fe`) : l'ancien LIVE annonçait une PR ouverte ; aucune PR ouverte n'a été trouvée le 09/12/2026. Statut à confirmer par le propriétaire. Décision encore attendue sur la ligne d'adresse « Bamako, Mali » (aucun champ d'adresse dans l'administration).
- Prochaine action : lire `ETAT_REPRISE_AGENT.md`, `Important/SUIVI.md` et les branches ; recevoir le rapport d'audit n° 1 et son complément du 9 décembre ; puis Phase 2 lot 2.1 sur base de test.
