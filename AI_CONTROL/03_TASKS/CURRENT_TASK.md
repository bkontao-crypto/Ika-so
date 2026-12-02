# Tâche en cours — TASK-023 / corrections P0 IKA SÔ

- Agent : ChatGPT (session du 2 décembre 2026).
- Statut : EN COURS — PR #134 maintenue en brouillon.
- Branche dédiée : fix/p0-security-2026-12-02, base main au commit 5cfc1721dc89a1b87edac05055ace42be6adb60a.
- Autorisation : décision explicite du propriétaire du 2 décembre 2026 : Option C pour les comptes Agence, mise à jour du cahier et du suivi, poursuite des corrections déjà autorisées, sans fusion ni déploiement.
- Règle Option C : le rôle affiché « Agence immobilière » ne suffit pas. La catégorie commerciale AGENCY exige une demande Agence approuvée ET un justificatif accepté/enregistré côté serveur. Tant que l'une des conditions manque, le compte reste « Agence — En attente de vérification » et les fonctions professionnelles AGENCY sont refusées.
- Périmètre actif : corrections P0 de sécurité déjà autorisées ; cahier des charges et ordonnance ; suivi et registres ; cohérence des états visibles Agence ; tests associés.
- Corrections présentes dans la PR : garde Owner contre MODERATOR hors moderation ; gardes Premium et Badge Étoile par rôle/permission ; droits financiers sensibles non délégables ; protection des emplacements Superadmin ; MFA fail-closed ; garde-fous du script de restauration ; migration additive 117 préparée.
- Complément UI : public/js/agency-application-state.js, public/js/pages/advertiser-apply.js, test/agency-application-state.test.js. L'écran distingue une demande approuvée sans RCCM accepté, un RCCM accepté sans approbation et le statut « Agence vérifiée » après double validation.
- Niveau d'autonomie : C, car une migration est incluse dans la PR. Migration 117 non exécutée ; aucun déploiement de migration autorisé.
- Exclusions strictes : aucune fusion ; aucun déploiement ; aucune exécution de migration réelle ; aucun accès/changement Neon, Render ou production ; aucune activation commerciale ; aucune opération réelle de sauvegarde/restauration.
- CI : workflow #2471 réussi sur le commit de code/tests bee4940f227f4e20278e1764f1ac03324a28f0d7 (861 tests). Ce résultat ne couvre pas les commits UI/tests ajoutés ensuite. Vérifier le workflow du head courant avant toute conclusion.
- À poursuivre : vérifier la CI du dernier head ; achever la matrice HTTP des 215 routes staff ; confirmer les états d'accès historiques Superadmin ; vérifier la présence opérationnelle de MFA_ENCRYPTION_KEY sans consulter de secrets ; préparer la recette navigateur/Android et la restauration jetable. Les validations APDP/juridiques restent hors de cette tâche.
