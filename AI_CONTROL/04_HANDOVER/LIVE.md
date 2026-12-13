# Relais IKA SÔ — 13/12/2026 — TASK-050 après intégration des interfaces

- Dépôt : `bkontao-crypto/Ika-so`.
- Branche de référence : `Nouvelle/Conception_de_sponsoring`.
- Tête de test vérifiée : `97b638c50bc4a6ece168565774f68e4e0661e71f`.
- `main` vérifié au SHA `f84de2a3586cf42bf82be3774d30e7be8fa7d4bc`.
- PR #265 (SQL), #267 (API) et #268 (UI) fusionnées dans la branche de test.
- PR #268 : https://github.com/bkontao-crypto/Ika-so/pull/268.
- PR #266 vers `main` reste ouverte et hors intervention.

## Vérification post-fusion

- Run GitHub Actions #49134371760 terminé avec succès.
- Jobs `test`, `docker` et `service-worker` tous réussis.
- La description de PR #268 indique 1179/1179 tests réussis, 0 échec.
- Comparaison `main` → branche de test : 83 commits en avance, 0 en retard au moment du contrôle.
- Les PR #265, #267 et #268 sont intégrées ; le statut antérieur « PR #268 ouverte en brouillon » est obsolète.

## Réalisé

- Migration additive 135 et rollback protégé, testés sur PostgreSQL isolé.
- API de soumission, historique, révisions, modération, recours, séparation du modérateur d'appel et escalade à 48 h.
- Blocage serveur de commande/paiement avant approbation et activation avant paiement confirmé.
- Espace annonceur `#/mes-campagnes-publicitaires`.
- File de modération `campaigns` dans Owner Control Center, protégée par `moderation`.
- Navigation, liste blanche analytique et sitemap raccordés.

## Limites et prochaine action

- Pas de téléversement direct de fichiers ; seuls annonces publiées et chemins de médias hébergés sont pris en charge.
- Pas de formulaire d'audience ; vidéo/carrousel, téléphone/WhatsApp et ciblage d'audience restent non activables avant leurs moteurs de diffusion.
- Aucun tarif, budget, paiement réel, activation commerciale, déploiement ou opération Neon/Render.
- Recette visuelle desktop/mobile et clair/sombre non réalisée.
- Aucun URL de préproduction identifié dans le suivi. Prochaine action : localiser/valider un environnement de préproduction isolé ou demander son URL au propriétaire, puis réaliser la recette sans modifier la production.
- Q41 (prolongation des campagnes) reste indécidée.
- Ne pas fusionner PR #266 ni modifier `main` sans autorisation explicite distincte.
