# Correctif PWA — retour de la connexion Google (08/12/2026)

- Agent : Claude. Branche : `fix/pwa-retour-connexion-google-2026-12-08`, depuis `main` `431e86f`. Demande du propriétaire ; fusion et déploiement non faits.
- Constat : dans l'application installée, l'écran resté derrière la page Google ne revérifiait jamais la session (cause probable, non reproduite sur téléphone).
- Correctif : `public/js/core/session-return.js` (revérification au retour au premier plan), branché dans `public/js/app.js` ; `public/sw.js` restampé.
- Tests locaux : `npm test` 975 réussis, 0 échec, 61 ignorés ; Chromium avec API simulée : `#/connexion` → page demandée.
- Prochaine action : propriétaire — fusionner, déployer sur Render, tester dans la PWA. Si échec : relever le téléphone (Android/iPhone) et l'écran obtenu.

---

# Relais — 06/12/2026 — TASK-032 callback PayDunya

- TASK-031 : terminée ; PR #196 et clôture documentaire PR #197 fusionnées.
- TASK-032 : PR #198 ouverte en brouillon sur la branche `test/task-032-paydunya-payout-callback-http-2026-12-06`, depuis `main` `c4415981fd50b4ff789a29b21246b0b3834baae8`.
- Tests HTTP ajoutés dans `test/payouts-pg.test.js) : signature invalide, token inconnu, callback authentifié avec vérification serveur, statut pending sans écriture financière, indisponibilité fournisseur sans validation abusive.
- CI réussie sur le HEAD `b0213137a44a2a1d9f68d45c892d8ba401c53849` : run #4360 (`47595786529`), étapes `npm ci`, `stamp-sw:check` et `npm test` réussies.
- Tests locaux non exécutés ; la preuve de validation est la CI GitHub sur le HEAD indiqué.
- Action suivante : après mise à jour des documents de suivi, revérifier la CI sur le nouveau HEAD exact. PR reste brouillon, aucune fusion.
- Fiche : `AI_CONTROL/03_TASKS/TASK-032_CALLBACK_RETRAIT_PAYDUNYA.md` ; rapport : `AI_CONTROL/08_REPORTS/2026-12-06_TASK-032_CALLBACK_PAYDUNYA.md`.
- Retraits désactivés. Aucun fournisseur réel, paiement, déploiement, Render/Neon/production, fusion ou opération destructive.
- Règles persistantes : propriétaire seul responsable des fusions ; pas de force-push ; vérifier les preuves avant toute déclaration de réussite.
