# Relais — 10/12/2026 — réconciliation documentaire IKA SÔ

- Mission : aligner les suivis existants sur l'état réel de `main`, sans doublons ni changement applicatif.
- Base vérifiée : `c72b37e18f7ce2fcc5f89a8e49739837e75c4357`.
- Branche : `docs/reconcile-project-followups-2026-12-10`.
- PR documentaire : [#232](https://github.com/bkontao-crypto/Ika-so/pull/232) — ouverte, non fusionnée.
- Fichiers réconciliés : 14 fichiers existants ; aucun nouveau dossier ni registre parallèle.
- PRs vérifiées comme fusionnées : #220 à #229 ; #227 valide les tests statiques responsive, #228 apporte les corrections d'accessibilité, #229 réconcilie une partie des suivis TASK-044.
- CI post-fusion vérifiées : #220/#221/#222/#223/#224/#225/#226/#227/#228 ; détails dans le backlog et les fiches de tâche.
- État réel TASK-044 : code et CI intégrés ; la recette réelle 360/390/768 px et certains contrôles clavier/lecteur d'écran ne sont pas certifiés.
- Le propriétaire a demandé de reporter les tests visuels : aucune recette mobile/visuelle ne doit être poursuivie pour l'instant.
- Prochaine priorité après la PR documentaire : reprendre TASK-025 (matrice HTTP staff, tests positifs/négatifs par rôle, accès aux pièces privées, sanctions, paiements et exports) dans le périmètre EXEC-001 ; aucun changement de production.
- CI PR #232 : runs #4931 (push) et #4932 (pull_request) échouent sur `npm run stamp-sw:check` : version Service Worker trouvée `ika-so-7b4806cef0`, version attendue `ika-so-62680582d5`.
- Le contrôle de `main` au commit de départ reproduit le même échec (runs #4921/#4922). La PR documentaire ne modifie volontairement ni `public/sw.js` ni le code ; traiter cette anomalie dans une tâche de correction applicative distincte.
- PR #232 reste ouverte et non fusionnée ; aucun déploiement ni changement de production.
