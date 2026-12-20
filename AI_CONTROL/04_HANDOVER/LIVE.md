# Relais IKA SÔ — 20/12/2026 — CORR-HEADER-BOOTSTRAP-001

- Demande : corriger les vérifications en échec de la PR #336.
- PR : https://github.com/bkontao-crypto/Ika-so/pull/336
- Branche : `fix/header-single-bootstrap-and-i18n` → `Nouvelle/Conception_de_sponsoring`.
- CI initiale run `50588404673` : Docker réussi ; test en échec car le motif ne reconnaissait pas le paramètre `force = false` de `render` ; Service Worker en échec pour empreinte périmée (`0b814503d4` attendue).
- Correctifs poussés : test `test/i18n.test.js` accepte la signature réelle de render ; `public/sw.js` aligné sur `ika-so-0b814503d4`.
- Commits : `f6689117e94f5fdf406d465598c1e9911aa0e8be`, puis `d0ce361dcaed698bf43f6a35c87a12628968eeb6`.
- Pas de modification de `main`, aucune fusion, aucun déploiement ni opération Render/Neon/production.
- Étape suivante : contrôler les résultats CI déclenchés par le dernier commit et confirmer qu'ils concernent le HEAD final. Fusion réservée au propriétaire.
