# Tâche courante — TASK-015 : recette fonctionnelle en préproduction

- Date : 20/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Objectif : poursuivre la validation du système de transactions immobilières par une recette fonctionnelle réelle dans le navigateur en préproduction.
- État : les étapes de développement précédentes sont terminées selon le relais ; la recette navigateur reste à exécuter.
- Prérequis bloquant : URL de l'environnement de préproduction non communiquée dans cette session. Ne pas remplacer par l'URL de production.
- Prochaine action : recevoir l'URL de préproduction, puis effectuer la recette selon le périmètre déjà autorisé et consigner les résultats vérifiables.
- Garde-fous : pas de paiement réel, pas de modification de données de production, pas d'opération Render/Neon, pas de déploiement ni de fusion sans autorisation distincte.

## Tâche clôturée — CORR-HEADER-FLICKER-001 / PR #337

- PR #337 — [Stopper le clignotement continu de l’en-tête après connexion](https://github.com/bkontao-crypto/Ika-so/pull/337).
- Branche : `fix/header-resize-observer-loop` → `Nouvelle/Conception_de_sponsoring`.
- Correctif : suppression de l'observation ResizeObserver auto-déclenchante sur `#nav-desktop`, recalcul au redimensionnement, test de non-régression et empreinte Service Worker actualisée.
- Empreinte corrigée : `ika-so-a5a27782b4`, commit `f0d6bded98d49312978c5a34f8570f77f9bc8238`.
- HEAD final de la PR : `c615e61c0c3201751829d9c00ef3d5a177d9396b`.
- CI finale #6128 : tests PostgreSQL, Docker et Service Worker réussis sur le HEAD final.
- PR fusionnée sur GitHub le 20/12/2026 à 08:08 UTC ; commit de fusion `8c3f12685fff0ce2c3138faeab784bc171466484`. La fusion n'a pas été effectuée par cet agent.
- Aucun déploiement ni opération Render/Neon/production effectué par cet agent.
