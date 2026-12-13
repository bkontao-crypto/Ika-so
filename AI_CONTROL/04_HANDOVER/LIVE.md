# Relais IKA SÔ — 13/12/2026 — correctif notification de validation des campagnes

- Dépôt : bkontao-crypto/Ika-so.
- Base/intégration : Nouvelle/Conception_de_sponsoring, commit 5d1992c5331484a70273d85fb1126706ef68c5a7.
- Branche active : fix/campaign-moderation-notification-route-2026-12-13.
- Niveau A : demande explicite « corrigez » ; voir AI_CONTROL/09_DECISIONS/APPROVALS.md.
- PR #266 vers main reste ouverte et hors intervention ; aucune fusion ni aucun déploiement autorisé.

## Correctif réalisé
- Les notifications staff CAMPAIGN_REVIEW, CAMPAIGN_APPEAL et CAMPAIGN_APPEAL_ESCALATED pointent désormais vers /owner#/campaigns.
- Le clic dans la boîte #/boite normalise aussi les anciennes notifications déjà enregistrées avec /owner#/requests vers la file de modération des campagnes.
- Tests ajoutés pour la destination serveur, les anciennes notifications et la préservation des autres liens.
- Le Service Worker inclut le nouveau module de destination et son empreinte de cache a été recalculée.

## Prochaine action
Relire le diff, contrôler les tests/CI, puis ouvrir une PR vers Nouvelle/Conception_de_sponsoring. Aucun test n'est déclaré réussi avant preuve CI.
