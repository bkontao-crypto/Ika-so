# Relais — 09/12/2026 — TASK-036 / Lot 1 : paramètres canoniques

- Décision propriétaire : TASK-035 validée ; Lot 1 de développement autorisé uniquement le 09/12/2026.
- Base de travail : main `3faab63a6498f4059dbb956ade9a6a1b8cce95c9` (PR #219 TASK-035 fusionnée dans main à 18:39:14 UTC).
- Branche active : `feat/task-036-lot1-parametres-canoniques-2026-12-09`.
- Fiche de tâche : `AI_CONTROL/03_TASKS/TASK-036_LOT1_PARAMETRES_CANONIQUES.md`.
- Périmètre autorisé : éditeur canonique du logo ; consentement analytique unique dans /profil ; liens Paiement en ligne et Badge Étoile ; valeurs par défaut communes de l'accueil ; distinction nom de marque / titre SEO.
- Réalisé sur la branche : module commun `public/js/shared/homepage-defaults.js` ; service unique de publication du logo via `site-header` ; route historique du logo redirigée vers ce service ; retrait du second writer `stats.saveLogo` ; éditeur Logo séparé de l'éditeur En-tête ; correction des liens d'activation ; libellés plus explicites ; tests ciblés ajoutés.
- Préservation : le texte public existant « Trouvez le lieu où commence votre histoire. » est conservé comme valeur de repli commune ; les valeurs déjà enregistrées ne sont pas réécrites.
- Contrôles réalisés : diff relu ; tests unitaires et suite CI réussis ; routes et permissions côté serveur vérifiées par les tests de garde.
- Exclusions toujours actives : lots 2 à 7 ; SQL/migrations/données ; secrets ; Render/Neon/production ; fournisseurs réels ; fusion et déploiement.
- Tests : CI #48381018358 réussie sur le HEAD `4b4161c8b4d5b2c2ff3861078604d767d5d621b7` ; `npm ci`, `stamp-sw:check`, `npm test` tous réussis.
- PR #220 : https://github.com/bkontao-crypto/Ika-so/pull/220 (ouverte en brouillon, non fusionnée).
- Prochaine action : attendre la revue du propriétaire sur la PR #220 ; aucune fusion ni mise en production sans accord distinct.
- TASK-035 : documentation validée et fusionnée ; aucun code applicatif n'a été modifié dans cette tâche.
- ROADMAP-PHASE0 : partielle, suspendue, non clôturée.
