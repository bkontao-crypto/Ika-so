# Relais — 10/12/2026 — TASK-044 / Corrections responsive et accessibilité

- Base : main au commit e5b2cd44388400de32ca7bb9bad067dd44cccc59 ; aucune PR ouverte au démarrage.
- Autorisation propriétaire TASK-044 : correctifs frontend réversibles, tests, recette publique et suivi ; niveau A ; fusion/déploiement exclus.
- Branche dédiée : feat/task-044-responsive-accessibility-real-tests-2026-12-10 ; PR #228 ouverte en brouillon.
- Implémenté : menu public modal avec aria-controls/expanded/labelledby, focus initial, boucle Tab/Shift+Tab, Échap, restauration du focus et des attributs inert/aria-hidden ; verrouillage/restauration du scroll du body.
- CSS : safe-area du tiroir et de la barre basse ; cibles tactiles 44 px ; ajustement de l'en-tête 360–380 px.
- Tests : cinq tests statiques ciblés ajoutés. CI HEAD final à confirmer ; l'empreinte SW doit être régénérée après les derniers changements JS.
- Recette TinyFish : accueil public chargé ; DevTools/Device Toolbar et redimensionnement impossibles. Les viewports 360/390/768 px restent NON TESTÉS réellement.
- Fichiers code : public/js/components/chrome.js, public/css/refonte.css, public/sw.js (empreinte VERSION uniquement), test/task-044-responsive-accessibility.test.js.
- Aucun accès authentifié, aucune soumission, aucune donnée, production, Render ou Neon modifiés.
- Prochaine action : lire l'attendu stamp-sw de la CI, régénérer l'empreinte, attendre CI complète, actualiser rapport et CURRENT_TASK.
