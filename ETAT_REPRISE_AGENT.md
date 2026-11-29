# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 29 novembre 2026 (UTC) — décisions du propriétaire sur les annonces par formule ; un abonnement actif ouvre la publication
- Branche : `feature/abonnement-ouvre-publication` (depuis `main` `1dbe71b`). Non fusionnée, pas de PR ouverte.
- Statut général : réalisé, non vérifié (aucun Node ni PostgreSQL dans l'environnement de l'agent) ; GitHub Actions à consulter sur la branche.
- Les fiches précédentes sont dans l'historique git de ce fichier.

## 1. Dernière tâche
Décisions du propriétaire (29/11/2026, répondues par formulaire) : (1) abonnement = annonces EN PLUS du gratuit, pendant toute la durée achetée : **validé** tel que déjà codé ; (2) un abonnement actif doit OUVRIR la publication même si le module PUBLICATION est fermé : **modifié** dans `server/services/publication-credits.js` (`open` : module ouvert OU monétisation allumée en général ET `ika_profiles.premium_until > now()` ; la coupure générale reste prioritaire) ; (3) remboursement : crédits déjà utilisés non repris, seuls les crédits libres sont retirés : **validé** tel que déjà codé.

## 2. Fichiers modifiés
- Modifié : `server/services/publication-credits.js`, cette fiche.
- Nouveau : `test/publication-abonnement-ouvre.test.js` (sans PostgreSQL).

## 3. Vérifications
- Dernière exécution réelle (avant cette tâche, `main` `0a5b492`) : `npm test` 680 réussis, 0 échec, 0 ignoré ; `stamp-sw:check` à jour.
- **Non exécuté pour cette tâche** : `npm test`, y compris le nouveau test. Statut : RÉALISÉ, NON VÉRIFIÉ. Rien dans `public/` n'a été modifié : pas de `stamp-sw`.
- Non exécuté : scénario PostgreSQL de bout en bout (abonné + module fermé + création d'annonce au-delà du quota) ; navigateur ; production.

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Précision à valider : « abonnement actif » = Premium en cours (`premium_until`), y compris un Premium accordé à la main ; une annonce au-delà du quota n'est possible que s'il reste un crédit libre (crédits des abonnements avec annonces incluses, ou crédits d'une formule de publication déjà payée). Un abonné sans crédit libre voit toujours le message de plafond.
- Choix de conception 3B restants non validés : période à partir de la validation, retour dans le quota après la période, crédit gardé si refus.
- Mise à la une = une annonce par achat ; champ vide = comportement d'avant : non validés explicitement.
- La prolongation gratuite existante (30 jours) s'applique aussi aux annonces payées ; le texte du formulaire annonce « 45 jours sans date de fin » même pour une annonce payée.
- Constaté, non modifié : le plafond ne compte pas les annonces programmées et n'est pas revérifié au renvoi ou à la prolongation ; deux envois simultanés peuvent passer sur la dernière place gratuite.
- Paiement des commandes en XOF seulement. Abonnements : avantages agences (§5.2) et états « Suspendu », « Résilié », « Expirant prochainement » non gérés. Emplacements de sponsoring (§6.2) non gérés.
- Documents non mis à jour pour cette décision : `ARCHITECTURE_MONETISATION.md` §11 et `SUIVI_EXECUTION.md` (à faire depuis un environnement qui lance `npm test`).
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6 ; `docs/` des écarts d'annonces expirées (PR #29).

## 5. Prochaine tâche exacte
1. Lire le résultat de GitHub Actions sur `feature/abonnement-ouvre-publication` ; s'il est au vert, ouvrir la PR (le propriétaire valide la fusion) ; sinon corriger.
2. Mettre à jour `ARCHITECTURE_MONETISATION.md` §11 et `SUIVI_EXECUTION.md` avec la décision (abonnement actif ouvre la publication, coupure générale prioritaire) ; ajouter un scénario PostgreSQL de bout en bout dans `test/annonces-par-formule-pg.test.js` (module PUBLICATION fermé, abonné avec annonces incluses : l'annonce au-delà du quota passe ; non-abonné : refus).
3. Recette navigateur du formulaire du produit et de `#/formules`.
4. Phase 4 : apporteurs d'affaires. Les règles ne sont pas dans le dépôt (une ligne dans `AUDIT_SYSTEME_ECONOMIQUE.md`) : demander au propriétaire la section du cahier d'ordonnance avant de coder.

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `SUIVI_EXECUTION.md` — tableau « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` — §9 à §11 ; `server/services/publication-credits.js` ; `server/services/listings.js` (méthode `create`).

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`git fetch`, `main` et la branche). Mettre cette fiche à jour à chaque tâche.
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 104. Retours arrière du plus récent au plus ancien : 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation. Ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Questions au propriétaire : toujours sous forme de formulaire à choix avec des réponses suggérées.
