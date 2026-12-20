# Tâche courante — CORR-HEADER-BOOTSTRAP-001 : correction de la PR #336

- Date : 20/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- PR : [#336 — Éviter le double rendu initial de l’en-tête et de la page](https://github.com/bkontao-crypto/Ika-so/pull/336).
- Branche de travail : `fix/header-single-bootstrap-and-i18n`.
- Branche cible : `Nouvelle/Conception_de_sponsoring`.
- Autorisation du propriétaire : « oui », après diagnostic des deux échecs CI ; correction autorisée sur la branche de la PR, suivi et relance CI. Aucune autorisation de fusion.
- Diagnostic initial (run `50588404673`) : test `le bootstrap ignore les hashchange précoces et ne lance qu'un rendu initial` échoue car l'expression de test ne reconnaît que `async function render()`, alors que la fonction est `async function render(force = false)`. Service Worker échoue : empreinte actuelle `ika-so-62e7791f77`, attendue `ika-so-0b814503d4`. Docker réussi.
- Corrections : expression du test élargie pour reconnaître les paramètres de `render` ; empreinte `public/sw.js` actualisée à `ika-so-0b814503d4`, valeur signalée par `scripts/stamp-sw.mjs --check` dans le contexte de fusion CI.
- Commits de correction : `f6689117e94f5fdf406d465598c1e9911aa0e8be` (test), `d0ce361dcaed698bf43f6a35c87a12628968eeb6` (Service Worker).
- Aucun changement de logique applicative, migration, dépendance, donnée, configuration, Render, Neon, production ou `main`.
- État : correctifs poussés ; nouvelle CI à contrôler sur le HEAD final.
- Prochaine action : vérifier tests, Docker et Service Worker. Ne pas fusionner sans autorisation distincte.
