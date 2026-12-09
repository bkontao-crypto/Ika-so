# Relais — 09/12/2026 — TASK-036 / Lot 1 : paramètres canoniques

- Décision propriétaire : TASK-035 validée ; Lot 1 de développement autorisé uniquement le 09/12/2026.
- Base de travail : main `3faab63a6498f4059dbb956ade9a6a1b8cce95c9` (PR #219 TASK-035 fusionnée dans main à 18:39:14 UTC).
- Branche active : `feat/task-036-lot1-parametres-canoniques-2026-12-09`.
- Fiche de tâche : `AI_CONTROL/03_TASKS/TASK-036_LOT1_PARAMETRES_CANONIQUES.md`.
- Périmètre autorisé : éditeur canonique du logo ; consentement analytique unique dans /profil ; liens Paiement en ligne et Badge Étoile ; valeurs par défaut communes de l'accueil ; distinction nom de marque / titre SEO.
- Réalisé sur la branche : module commun `public/js/shared/homepage-defaults.js` ; service unique de publication du logo via `site-header` ; route historique du logo redirigée vers ce service ; retrait du second writer `stats.saveLogo` ; éditeur Logo séparé de l'éditeur En-tête ; correction des liens d'activation ; libellés plus explicites ; tests ciblés ajoutés.
- Préservation : le texte public existant « Trouvez le lieu où commence votre histoire. » est conservé comme valeur de repli commune ; les valeurs déjà enregistrées ne sont pas réécrites.
- Contrôles à faire : revue des diffs ; tests unitaires et suite CI ; vérifier les routes et permissions côté serveur.
- Exclusions toujours actives : lots 2 à 7 ; SQL/migrations/données ; secrets ; Render/Neon/production ; fournisseurs réels ; fusion et déploiement.
- Tests : premier contrôle a signalé une empreinte service worker périmée ; empreinte actualisée. Run #48379845945 en cours ; ne pas annoncer de réussite avant lecture des journaux et de la conclusion.
- PR #220 : https://github.com/bkontao-crypto/Ika-so/pull/220 (ouverte en brouillon, non fusionnée).
- Prochaine action : consulter le run #48379845945, vérifier tous les tests et corriger les éventuels échecs.
- TASK-035 : documentation validée et fusionnée ; aucun code applicatif n'a été modifié dans cette tâche.
- ROADMAP-PHASE0 : partielle, suspendue, non clôturée.
