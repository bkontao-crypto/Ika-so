# Tâche courante — TASK-050 : correctif des notifications de modération publicitaire

- Date : 13/12/2026.
- Branche d'intégration : Nouvelle/Conception_de_sponsoring (base vérifiée : 5d1992c5331484a70273d85fb1126706ef68c5a7).
- Branche de travail : fix/campaign-moderation-notification-route-2026-12-13.
- Niveau : A ; demande explicite du propriétaire « corrigez » consignée dans AI_CONTROL/09_DECISIONS/APPROVALS.md.
- PR #266 vers main reste ouverte et hors intervention.
- Périmètre : faire ouvrir les notifications de soumission, recours et escalade directement dans Owner Control Center > Campagnes publicitaires ; corriger aussi les notifications déjà enregistrées avec l'ancien lien ; ajouter les tests ciblés.
- Exclusions : aucune fusion, aucun déploiement, aucune opération Render/Neon/production, aucune migration, aucun changement tarifaire ou paiement réel.
- Un seul agent écrivain sur ce correctif.

## Étapes
- [x] Vérifier les liens de notification et la route réelle #/campaigns.
- [x] Corriger les destinations serveur et la navigation des notifications existantes.
- [x] Ajouter les tests unitaires de destination et de soumission.
- [x] Relire le diff et ouvrir la PR #270 vers Nouvelle/Conception_de_sponsoring.
- [ ] Vérifier la CI distante sur le dernier commit ; fusion réservée au propriétaire.
