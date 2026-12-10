# TASK-044 — Corrections responsive ciblées et recette d'accessibilité réelle

- Date : 10/12/2026.
- Référence : TASK-035 §8–§10, TASK-042 et TASK-043.
- Autorisation exacte du propriétaire : « J'autorise TASK-044 : poursuivez les corrections responsive ciblées, les tests réels, les vérifications d'accessibilité et les documents de suivi, conformément aux garde-fous du dépôt. »
- Niveau : A — branche dédiée, correctifs frontend réversibles, tests, suivi et PR ; aucune fusion par l'agent.
- Base : `main` au commit `e5b2cd44388400de32ca7bb9bad067dd44cccc59`.
- Branche de travail : `feat/task-044-responsive-accessibility-real-tests-2026-12-10`.
- Statut initial : EN COURS.
- Contexte : TASK-043 a confirmé 1 090/1 090 tests sur main ; la recette visuelle aux viewports 360/390/768 px reste non certifiée.
- Tentative navigateur : l'environnement TinyFish ne permet pas d'ouvrir DevTools ni de redimensionner le viewport. L'observation publique a confirmé le chargement de l'accueil, mais aucune largeur mobile/tablette n'est déclarée testée.

## 1. Objectifs
1. Corriger les défauts responsive et clavier/accessibilité confirmés dans le shell public, sans réécriture globale.
2. Protéger le tiroir de navigation mobile comme dialogue modal accessible : annonce d'état, confinement du focus, inertie du contenu de fond, Échap et restitution du focus.
3. Vérifier les zones tactiles et les espaces de sécurité mobiles (encoches/barre système).
4. Ajouter des tests automatisés ciblés, sans nouvelle dépendance ni modification du workflow.
5. Tenter une recette réelle sur les surfaces publiques et distinguer strictement les contrôles exécutés des dimensions impossibles à émuler.
6. Mettre à jour les documents de suivi existants et ouvrir une PR brouillon.

## 2. Périmètre autorisé
- `public/js/components/chrome.js` : tiroir de navigation mobile et gestion clavier/focus/ARIA.
- `public/css/refonte.css` : corrections responsive ciblées, zones tactiles et safe-area.
- `public/sw.js` : mise à jour mécanique de l'empreinte VERSION générée par `npm run stamp-sw`, sans changement de stratégie de cache.
- `test/task-044-responsive-accessibility.test.js` : tests de non-régression ciblés.
- Fiche TASK-044, rapport, APPROVALS, CURRENT_TASK, LIVE et suivi de réalisation existant.
- Recette navigateur publique en lecture seule ; aucun formulaire soumis.

## 3. Invariants
- Conserver les routes, les liens, les règles de visibilité de navigation, le thème, les préférences et les comportements de session.
- Ne modifier aucune permission, API, endpoint, donnée, règle métier ou logique de publication/paiement.
- Ne pas introduire de dépendance ; ne pas modifier package.json, package-lock.json, workflow ou Dockerfile.
- Respecter les préférences reduced-motion et les styles existants.
- Ne jamais masquer les contrôles de fond sans les restaurer à la fermeture du dialogue.

## 4. Exclusions
Aucune fusion dans main ; aucun déploiement, Render, Neon ou production ; aucun SQL, migration, écriture de données, secret, dépendance, workflow, permission métier, endpoint, rollback ou changement de règles commerciales. Aucun login ou action métier dans la recette publique.

## 5. Critères d'acceptation
- [ ] Le bouton du menu expose aria-controls et aria-expanded exacts.
- [ ] Le menu modal reçoit le focus et confine Tab/Shift+Tab.
- [ ] Le contenu de fond est inert pendant l'ouverture puis restauré à l'identique.
- [ ] Le scroll du body est bloqué pendant le dialogue puis sa valeur inline initiale est restaurée.
- [ ] Échap et le bouton fermer ferment le menu et rendent le focus au déclencheur.
- [ ] Les liens du menu ferment le dialogue sans casser la navigation.
- [ ] Les zones tactiles et safe-area ont des règles adaptées.
- [ ] Tests ciblés TASK-044 réussis ; suite npm test complète réussie dans CI sur le HEAD final.
- [ ] Recette réelle aux viewports 360/390/768 px effectuée si un outil le permet ; sinon la limite reste explicitement non certifiée.
- [ ] Rapport et relais mis à jour ; PR brouillon ouverte.
- [ ] Aucun déploiement ni fusion par l'agent.

## 6. Résultats
À compléter avec les fichiers réellement modifiés, les anomalies confirmées, les tests et preuves CI, les limites de recette réelle et l'état de la PR.
