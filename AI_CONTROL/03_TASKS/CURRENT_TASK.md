# Tâche courante — CORR-HEADER-I18N-002 : correction de la PR #335

- Date : 20/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Branche d'intégration : `Nouvelle/Conception_de_sponsoring`, HEAD vérifié `2167fba6834a1bfc4cf51fc1b1325b955414a3d2`.
- Branche de travail : `fix/sponsoring-language-header-flicker`.
- PR : [#335 — Corriger le clignotement de l’en-tête au changement de langue](https://github.com/bkontao-crypto/Ika-so/pull/335), cible `Nouvelle/Conception_de_sponsoring`.
- Autorisation : « corrigez PR n°335 et ses vérifications en échec avant de continuer » ; niveau A. Fusion réservée au propriétaire.
- Objectif : corriger les contrôles CI en échec sans élargir le comportement de la correction i18n.
- Diagnostic initial : run CI `50582573764` ; job `test` : 1 échec sur 1 294 (1 293 réussis), assertion de `test/login-langue-selecteur.test.js` trop stricte sur les espaces de formatage de `language-selector.js` ; job `service-worker` : empreinte périmée ; job `docker` réussi.
- Corrections : assertions de contrat tolérant les espaces autour de l'argument `onClick` et de `addEventListener` ; constante `VERSION` de `public/sw.js` mise à `ika-so-62e7791f77`, valeur signalée par le contrôle CI.
- Fichiers de correction : `test/login-langue-selecteur.test.js`, `public/sw.js`. Suivi : `AI_CONTROL/03_TASKS/CURRENT_TASK.md`, `AI_CONTROL/04_HANDOVER/LIVE.md`, `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Migrations/dépendances/données : aucune.
- CI initiale : 1 293 tests réussis, 1 échoué ; Docker réussi ; Service Worker échoué. Nouvelle CI à vérifier sur le HEAD final.
- Exclusions respectées : aucun changement de `main`, aucune fusion, aucun déploiement, aucune opération Render/Neon/production.
- Prochaine action : vérifier les trois jobs CI sur le dernier HEAD de la PR #335 ; laisser la fusion au propriétaire.
