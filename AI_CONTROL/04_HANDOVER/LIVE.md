# Relais IKA SÔ — 20/12/2026 — CORR-HEADER-FLICKER-001

- PR : https://github.com/bkontao-crypto/Ika-so/pull/337
- Branche : `fix/header-resize-observer-loop` → `Nouvelle/Conception_de_sponsoring`.
- Correctif applicatif de la PR : suppression de l'observation auto-déclenchante de `#nav-desktop`, recalcul sur redimensionnement, test de non-régression.
- Échec CI identifié : empreinte Service Worker périmée ; CI attendait `ika-so-a5a27782b4`.
- Correction poussée dans `public/sw.js` : `ika-so-a5a27782b4` (commit `f0d6bded98d49312978c5a34f8570f77f9bc8238`).
- Docker du run initial réussi ; test PostgreSQL encore en cours lors du diagnostic. Contrôler la nouvelle CI sur le HEAD final.
- Aucun changement de `main`, aucune fusion, aucun déploiement ni opération Render/Neon/production.
- Suite : vérifier tous les contrôles CI ; toute fusion nécessite une autorisation distincte.
