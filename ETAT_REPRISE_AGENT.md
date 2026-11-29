# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 29 novembre 2026 (UTC) — scénario PostgreSQL « un abonnement actif ouvre la publication » : réussi sur GitHub Actions
- Branche : `test/publication-abonnement-pg` (depuis `main` `304bbc0`, qui contient la PR #34 fusionnée à 10:04). PR #35 ouverte, non fusionnée.
- Statut général : terminé et vérifié par GitHub Actions (PostgreSQL 16) ; en attente de la fusion par le propriétaire.
- Les fiches précédentes sont dans l'historique git de ce fichier.

## 1. Dernière tâche
Écriture du scénario PostgreSQL demandé par la fiche précédente, dans un NOUVEAU fichier (pas dans `annonces-par-formule-pg.test.js`, pour ne pas fragiliser un test vert). Module PUBLICATION fermé pendant tout le test : abonnement « Pro » (3 annonces incluses) payé par webhook signé → 3 crédits ; 1re annonce dans le quota gratuit ; 2e annonce (au-delà du quota) passe et consomme un crédit (reste en modération) ; compte sans abonnement : refus au-delà du quota ; abonnement expiré (`premium_until` passé) : refus, crédits intacts ; abonnement de nouveau actif : passe ; coupure générale de la monétisation : refus avec message « Plafond atteint », même pour l'abonné ; réactivation : le dernier crédit se consomme. Aucun défaut du code constaté.

## 2. Fichiers modifiés
- Nouveau : `test/publication-abonnement-pg.test.js`.
- Modifié : cette fiche. Aucun code applicatif, aucune migration, rien dans `public/` (pas de `stamp-sw`).

## 3. Vérifications
- GitHub Actions, PR #35, commit `75ebba1` : 2 checks `test` réussis (suite complète avec PostgreSQL 16, nouveau test inclus), relus sur GitHub par l'agent. Le propriétaire a aussi indiqué « test réussi ».
- Non exécuté par l'agent : `npm test` en local (pas de Node ni PostgreSQL dans son environnement). Nombre exact de tests de la suite non relevé.
- Non exécuté : navigateur (formulaire du produit, `#/formules`), production.

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Précision à valider : « abonnement actif » = Premium en cours (`premium_until`), y compris un Premium accordé à la main ; une annonce au-delà du quota n'est possible que s'il reste un crédit libre. Un abonné sans crédit libre voit toujours le message de plafond.
- Choix de conception 3B restants non validés : période à partir de la validation, retour dans le quota après la période, crédit gardé si refus.
- Mise à la une = une annonce par achat ; champ vide = comportement d'avant : non validés explicitement.
- La prolongation gratuite existante (30 jours) s'applique aussi aux annonces payées ; le texte du formulaire annonce « 45 jours sans date de fin » même pour une annonce payée.
- Constaté, non modifié : le plafond ne compte pas les annonces programmées et n'est pas revérifié au renvoi ou à la prolongation ; deux envois simultanés peuvent passer sur la dernière place gratuite.
- Paiement des commandes en XOF seulement. Abonnements : avantages agences (§5.2) et états « Suspendu », « Résilié », « Expirant prochainement » non gérés. Emplacements de sponsoring (§6.2) non gérés.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6 ; `docs/` des écarts d'annonces expirées (PR #29).
- Branches anciennes à supprimer par le propriétaire si elles sont fusionnées : `feature/publication-payante`, `feature/abonnement-ouvre-publication`, `feature/economie-phase-2` (PR #25 fermée, non fusionnée, remplacée par `main`).

## 5. Prochaine tâche exacte
1. Le propriétaire fusionne la PR #35 (checks au vert).
2. Recette navigateur du formulaire du produit et de `#/formules` (à faire par le propriétaire ou un agent avec navigateur).
3. Phase 4 : apporteurs d'affaires. Les règles ne sont pas dans le dépôt (une ligne dans `AUDIT_SYSTEME_ECONOMIQUE.md`) : demander au propriétaire la section du cahier d'ordonnance avant de coder.

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `SUIVI_EXECUTION.md` — tableau « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` — §9 à §11 ; `server/services/publication-credits.js` ; `server/services/listings.js` (méthode `create`) ; `test/publication-abonnement-pg.test.js`.

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`git fetch`, `main` et la branche). Mettre cette fiche à jour à chaque tâche.
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 104. Retours arrière du plus récent au plus ancien : 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation. Ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Questions au propriétaire : toujours sous forme de formulaire à choix avec des réponses suggérées.
