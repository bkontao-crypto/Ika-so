# Tâche courante — TASK-050 : amélioration du formulaire annonceur

- Date de mise à jour : 13/12/2026.
- Branche de référence et d'intégration : Nouvelle/Conception_de_sponsoring.
- Base de travail vérifiée : 250e4b79525de3551a716bbea92acd582382a089.
- Branche de travail : fix/task-050-upload-image-formulaire-simple-2026-12-13.
- Niveau : A ; autorisation propriétaire consignée dans AI_CONTROL/09_DECISIONS/APPROVALS.md.
- PR #266 vers main reste ouverte et hors intervention.
- Périmètre : téléversement d'image JPEG/PNG/WebP (2 Mo maximum) depuis appareil, stockage PostgreSQL existant, aperçu privé annonceur/modération, formulaire simplifié avec options avancées repliées, tests et documentation.
- Exclusions : aucune migration, aucun tarif/paiement/activation commerciale, aucune opération Render/Neon/production, aucun déploiement, aucune fusion vers main, aucune fusion de PR par l'agent.
- Un seul agent écrivain sur ce sous-lot ; aucune autre PR ouverte hormis la PR #266 de promotion.

## Étapes
- [ ] Implémenter le téléversement et les contrôles serveur.
- [ ] Simplifier le formulaire annonceur et la correction/resoumission.
- [ ] Autoriser la lecture du média uniquement au propriétaire/personnel avant activation, et au public uniquement pour une campagne active.
- [ ] Ajouter les tests de service et UI.
- [ ] Mettre à jour LIVE et la fiche TASK-050 ; ouvrir une PR vers la branche de test.
- [ ] Vérifier le CI ; aucune fusion par l'agent.
