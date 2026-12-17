# Relais IKA SÔ — 17/12/2026 — CORR-TASK015-OPEN-CASE-001

- PR #329 fusionnée dans `Nouvelle/Conception_de_sponsoring` au commit `2b942655b6e49807b08d4d2be3e51418538250a8`.
- Autorisation A reçue pour diagnostiquer/corriger le bouton « Ouvrir le dossier » des transactions et soumettre une PR ; fusion réservée au propriétaire.
- Branche dédiée `fix/task-015-open-transaction-case-button-2026-12-17` créée depuis le HEAD d'intégration vérifié ; aucune modification de `main`.
- Diagnostic : `scrollIntoView` non protégé se trouvait avant le `try` de lecture détaillée ; une erreur de compatibilité pouvait interrompre le clic avant le GET et sans retour visible. Le test PostgreSQL ne couvrait pas l'ouverture réussie par les deux parties.
- Correctif frontend : défilement protégé, état accessible/anti-double-clic, panneau de détail annoncé, message d'erreur et bouton Réessayer.
- Tests ajoutés : GET détaillé autorisé pour propriétaire et contrepartie ; contrat UI du bouton et du panneau.
- Service Worker : le premier CI a révélé une empreinte périmée ; seule la constante VERSION générée de `public/sw.js` a été actualisée à `ika-so-a7840f1e73`.
- Fichiers modifiés : `public/js/pages/transactions.js`, `public/sw.js` (empreinte uniquement), `test/transactions-pg.test.js`, `test/transactions-ui-contract.test.js`, suivis `CURRENT_TASK.md`, `LIVE.md` et `APPROVALS.md`.
- PR #330 ouverte en brouillon vers la branche d'intégration ; le contrôle initial Docker a réussi, le Service Worker a échoué sur l'empreinte périmée et le job PostgreSQL était encore en cours. Empreinte régénérée ; CI du HEAD courant à vérifier.
- Migration/données/permissions/API métier : aucune modification.
- Tests locaux non exécutés ; CI à contrôler sur le dernier HEAD.
- Prochaine action : vérifier tous les jobs CI, corriger les éventuels échecs, puis laisser la fusion au propriétaire.
- Aucun déploiement, aucune opération Neon/Render/production, aucun paiement réel, aucune fusion par l'agent.
