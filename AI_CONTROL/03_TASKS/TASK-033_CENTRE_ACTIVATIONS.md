# TASK-033 — Application de la feuille de route « Centralisation et activation intelligente des modules »

- Session : 06/12/2026.
- Dépôt : `github.com/bkontao-crypto/Ika-so`, base `main` au commit `42a5b24` (clone local).
- Statut : implémentation terminée et testée en local ; livraison par branche à créer côté propriétaire
  (aucune authentification GitHub dans l'environnement d'exécution — voir « Limite »).
- Autorisation appliquée : modifications réversibles, documentation, tests, branche dédiée. Aucune fusion,
  aucun déploiement, aucune écriture en base de production, aucun appel réel à un fournisseur.

## Périmètre livré, phase par phase

| Phase | Livrable |
|---|---|
| 0 — Reprise | État du dépôt, HEAD, fichiers concernés, inventaire des interrupteurs. |
| 1 — Inventaire | Audit des interrupteurs frontend, routes, services, réglages, variables d'environnement. |
| 2 — Registre | 15 capacités classées dans les 6 familles, dépendances justifiées par le code. |
| 3 — Moteur | `server/lib/capabilities.js` + `server/lib/activation-checks.js` ; états vérifiés ; refus motivés. |
| 4 — Centre | `v-activations.js` : une commande centrale ou un renvoi vers l'écran officiel. |
| 5 — Dépendances | Fermeture transitive, contrôle serveur, refus explicite à l'activation. |
| 6 — Assistant | Plan guidé, étapes manquantes, confirmation commerciale, activation contrôlée. |
| 7 — Anomalies | Éléments sans interrupteur classés ; réglages sans effet documentés avec décision. |
| 8 — Tests | Registre statique + intégration PostgreSQL (permissions, dépendances, options, concurrence). |
| 9 — Documentation | Fiches par module, mise à jour du suivi, branche et diff. |

## Décisions structurantes

1. **Une seule commande par fonction.** Seules quatre commandes restent centralisées (Commentaires, Avis,
   Messagerie, Collecte d'audience). Toutes les autres renvoient vers leur écran métier : le Centre ne
   duplique pas des écrans qui portent déjà leurs propres garde-fous.
2. **Obligatoire / facultatif distingués dans le registre**, pas dans l'interface. Une option absente
   (paiement en ligne pour Premium, WhatsApp pour le CRM, pièces jointes pour la messagerie) n'empêche
   jamais l'activation.
3. **« Prêt » exige une preuve.** Aucun état « Prêt » n'est affiché sans contrôles exécutés et réussis
   récemment ; sinon l'état est « Actif — non vérifié », « Configuration requise », « Bloqué par une
   dépendance » ou « Erreur ».
4. **Le contrôle de dépendance est serveur.** Même une requête forgée est refusée si une dépendance
   obligatoire est fermée ; le message cite la dépendance.
5. **Aucun secret renvoyé.** Les contrôles ne disent que présent / absent / invalide.
6. **Décisions commerciales explicites.** Paiement en ligne et Badge Étoile exigent `confirm: true`.
7. **Concurrence protégée.** Un état attendu obsolète renvoie 409 au lieu d'écraser un changement.

## Limite de livraison

L'environnement d'exécution n'a aucune authentification GitHub (`git push` demande un identifiant), et
aucun profil d'intégration GitHub n'est connecté. Le travail est donc livré sous forme de **branche locale
+ diff** prêt à pousser :

```bash
git checkout -b feat/task-033-centre-activations-2026-12-06
git add server/lib/capabilities.js server/lib/activation-checks.js \
        server/services/activations.js server/routes/index.js \
        public/js/owner/v-activations.js public/css/owner-modern.css \
        test/capabilities-registry.test.js test/centre-activations-guide.test.js \
        test/staff-routes-guard.test.js \
        docs/activations/FICHES_INSTRUCTION_MODULES.md \
        AI_CONTROL/03_TASKS/TASK-033_CENTRE_ACTIVATIONS.md
git commit -m "feat(activations): registre canonique, moteur de dépendances et assistant guidé"
git push -u origin feat/task-033-centre-activations-2026-12-06
```

## Preuves d'exécution

- `node --test test/capabilities-registry.test.js` : 6/6.
- `node --test test/centre-activations-guide.test.js` (PostgreSQL) : 1/1.
- `node --test test/centre-activations.test.js` (socle TASK-021) : 1/1, inchangé.
- Suite complète sous Node 22 (version de la CI) : résultat consigné dans le rapport.
