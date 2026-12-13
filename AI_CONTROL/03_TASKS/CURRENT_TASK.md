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
- [x] Implémenter le téléversement JPEG/PNG/WebP via le stockage PostgreSQL existant, avec limite de 2 Mo et contrôle du format réel côté serveur.
- [x] Simplifier le formulaire : cinq champs principaux, options avancées repliées, aperçu de l'image et sélecteur de fichier ; correction/resoumission accepte un nouveau visuel.
- [x] Protéger la lecture du média : annonceur propriétaire et personnel pendant la modération ; public uniquement après activation réelle.
- [x] Ajouter les tests unitaires et les assertions UI.
- [ ] CI distante et revue finale du diff en attente.
- [ ] Ouvrir une PR vers la branche de test et vérifier le CI ; aucune fusion par l'agent.
