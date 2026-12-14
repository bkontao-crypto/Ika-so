# Tâche courante — TASK-051 : raccordement des campagnes aux interfaces

- Date : 13/12/2026.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`.
- Branche de travail : `feat/task-051-campaign-placement-access-responsive-2026-12-13`.
- Niveau A : demande explicite du propriétaire consignée dans AI_CONTROL/09_DECISIONS/APPROVALS.md.
- PR #271 ouverte en brouillon vers la branche de test ; aucune fusion ni aucun déploiement.
- Périmètre code : Découvrir, Annonceurs, Partenaires, fiche de bien, Carte, accès agence ; distinction Publicité / À la une / partenaires boostés.
- Exclusions : aucune migration, aucun nouveau placement en base, aucun tarif/paiement, aucune opération Render/Neon/production, aucun travail sur main.
- Un seul agent écrivain sur cette tâche.

## Étapes
- [x] Vérifier les consignes, l'état des branches, les PR ouvertes et les autorisations antérieures.
- [x] Créer la branche temporaire depuis le HEAD vérifié de la branche de test.
- [x] Raccorder les emplacements publics et l'accès professionnel.
- [x] Ajouter les tests ciblés et mettre à jour l'empreinte du Service Worker.
- [x] CI GitHub #49170505679 : tests 1 187/1 187 réussis ; Docker réussi ; Service Worker réussi.
- [x] Ouvrir la PR #271 vers `Nouvelle/Conception_de_sponsoring`.
- [ ] Essais réels desktop/mobile sur préproduction authentifiée : non exécutés, l'URL Render fournie n'étant pas accessible via l'outil navigateur et aucun navigateur authentifié n'étant disponible.
