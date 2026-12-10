# Tâche courante — réconciliation du suivi IKA SÔ

- Date : 10/12/2026.
- Dépôt : `bkontao-crypto/Ika-so`.
- Base de départ vérifiée : `main` au commit `c72b37e18f7ce2fcc5f89a8e49739837e75c4357`.
- Mission : réconcilier les documents de suivi existants dans une seule PR documentaire, sans créer de nouveau registre ni toucher au code applicatif.
- Branche : `docs/reconcile-project-followups-2026-12-10`.
- PR documentaire : [#232](https://github.com/bkontao-crypto/Ika-so/pull/232), ouverte pour revue ; non fusionnée.
- Portée : backlog, relais, journal principal, journal chronologique, index Dossier_Suivi et fiches dont les statuts étaient devenus obsolètes.
- Garde-fous : aucune modification applicative, aucune donnée, aucune migration, aucun accès/changement Render/Neon/production, aucun déploiement ; fusion de la PR réservée à un accord distinct.
- Tests visuels/mobile : reportés à la demande du propriétaire. Ne pas reprendre les tests sur téléphone tant qu'il ne les redemande pas.
- Après cette PR : reprendre en priorité TASK-025, matrice d'accès staff et couverture HTTP par rôle ; préserver l'ordre des risques sensibles (pièces privées, sanctions, rôles, paiements, exports). Les validations visuelles de TASK-015/016/037/042/043/044 restent différées.
- CI PR #232 : échec au contrôle `npm run stamp-sw:check` ; le fichier `public/sw.js` contient `ika-so-7b4806cef0` alors que le script attend `ika-so-62680582d5`.
- Le même échec est présent sur la base `main` au commit de départ `c72b37e18f7ce2fcc5f89a8e49739837e75c4357` (runs #4921/#4922). Il s'agit donc d'un blocage préexistant à la PR documentaire ; aucun fichier applicatif/service worker ne sera modifié dans cette PR.
- Statut : PR documentaire ouverte, contenu réconcilié ; CI bloquée par l'empreinte Service Worker déjà périmée sur `main`. Fusion non effectuée.