# Tâche courante — CORR-HEADER-001 : rendu unique de l’en-tête au démarrage

- Date : 17/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD de départ `590545d7843514209ff81cb543eb05cac0efe210` (après fusion de la PR #324).
- PR #324 fusionnée par le propriétaire ; CI post-fusion run `50128576327` réussie.
- PR #266 reste ouverte vers `main` ; elle n’est pas modifiée par cette tâche.
- Autorisation : demande explicite du propriétaire le 17/12/2026 : « corrige ce problème maintenant traiter cela dans une branche GitHub dédiée, sans toucher à `main` ». Niveau A : correction frontend réversible, tests, branche dédiée et PR vers la branche d’intégration ; fusion réservée au propriétaire.
- Branche de travail : `fix/header-double-render-2026-12-17`.
- Diagnostic : le rendu initial appelait plusieurs fois `renderChrome()` pendant le démarrage. `mount()` utilise `replaceChildren()`, ce qui détruit puis recrée les liens et actions de l’en-tête ; les déclencheurs concurrents étaient le rendu de route, `onSession`, `loadHeader()` et les événements de connectivité.
- Correction : différer le premier rendu du chrome jusqu’à la fin du chargement initial ; supprimer le rendu redondant dans `loadHeader()` ; ignorer les notifications de session/connectivité pendant ce bootstrap ; conserver les mises à jour ultérieures.
- Empreinte Service Worker : CI a détecté l’empreinte périmée après modification de `app.js` ; `public/sw.js` a été actualisé à `ika-so-a0aa81ab95`, valeur attendue par le contrôle sur le code corrigé.
- PR #326 ouverte en brouillon vers `Nouvelle/Conception_de_sponsoring` : https://github.com/bkontao-crypto/Ika-so/pull/326.
- Fichiers modifiés : `public/js/app.js`, `public/js/components/chrome.js`, `public/sw.js`, `test/header-responsive.test.js`, `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, `AI_CONTROL/04_HANDOVER/LIVE.md`, `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Test de non-régression ajouté pour vérifier le bootstrap unique et l’absence de rendu secondaire dans `loadHeader()` et les événements de connectivité.
- Tests locaux : non exécutés dans cette session. Première CI run `50129702751` : test et Docker encore en cours au dernier relevé ; Service Worker échoué uniquement à cause de l’empreinte périmée, corrigée ensuite. Nouvelle CI sur le HEAD final à contrôler.
- Recette visuelle navigateur : non effectuée ; à vérifier après intégration dans l’environnement de test.
- Exclusions : aucun changement de `main`, aucune fusion par l’agent, aucun déploiement, aucune opération Render/Neon/production, aucune modification de données, API métier, migration ou dépendance.

## Garde-fous

Un seul agent écrivain sur cette correction. PR destinée exclusivement à `Nouvelle/Conception_de_sponsoring`. Fusion réservée au propriétaire. Ne pas déclarer la correction visuellement validée avant une vérification navigateur après intégration.
