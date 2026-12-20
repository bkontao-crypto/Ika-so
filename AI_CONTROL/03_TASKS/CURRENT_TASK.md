# Tâche courante — CORR-HEADER-FLICKER-001 : correction de la PR #337

- Date : 20/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- PR : [#337 — Stopper le clignotement continu de l’en-tête après connexion](https://github.com/bkontao-crypto/Ika-so/pull/337).
- Branche : `fix/header-resize-observer-loop` → `Nouvelle/Conception_de_sponsoring`.
- Autorisation du propriétaire : « oui », après diagnostic CI ; corrections du Service Worker, suivi et relance CI autorisés. Aucune autorisation de fusion.
- Cause CI initiale : `scripts/stamp-sw.mjs --check` signale `ika-so-0b814503d4` périmée ; empreinte attendue par le contrôle sur la fusion PR : `ika-so-a5a27782b4`. Docker réussi ; tests PostgreSQL encore en cours lors du diagnostic.
- Correction poussée : `public/sw.js` aligné sur `ika-so-a5a27782b4`, commit `f0d6bded98d49312978c5a34f8570f77f9bc8238`.
- Portée applicative initiale de la PR : suppression de l'observation ResizeObserver auto-déclenchante sur `#nav-desktop`, recalcul sur resize et test de non-régression. Aucun changement de données, migration, dépendance ou configuration.
- Aucune fusion, aucun déploiement, aucune opération Render/Neon/production et aucune modification de `main`.
- État : correction Service Worker poussée ; CI du nouveau HEAD à vérifier.
- Prochaine action : confirmer que les tests, Docker et Service Worker passent sur le HEAD final. Fusion réservée au propriétaire.
