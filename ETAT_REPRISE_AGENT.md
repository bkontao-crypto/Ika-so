# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 29 novembre 2026, ~11 h 30 (Africa/Bamako = UTC) — Phase 4 (apporteurs d'affaires), partie serveur terminée
- Branche : `feature/apporteurs-affaires` (depuis `test/publication-abonne-pg`, elle-même issue de `main` `304bbc0` : contient aussi le scénario PostgreSQL et la recette 3B). Non fusionnée.
- Statut général : Phase 4 serveur terminée et vérifiée en local ; écrans de la Phase 4 à faire.
- Les fiches précédentes sont dans l'historique git de ce fichier.

## 1. Dernière tâche
Phase 4, partie serveur : programme des apporteurs d'affaires (cahier §14, extrait dans `docs/CAHIER_APPORTEURS.md`).
- Décisions du propriétaire (29/11, formulaire) : premier apporteur prioritaire ; 90 jours de validité par défaut ; commissions validées à la main ; aucun paiement en Phase 4.
- Inscription (règlement versionné accepté), validation par l'équipe, code de 8 caractères, lien `/?ref=CODE` capté à l'inscription (`referralCode`).
- Prospects déclarés, priorité au premier apporteur (verrou par prospect, perdant enregistré avec motif), commissions au montant copié du barème (0 et inactif par défaut), validation/blocage/refus manuels, contestations, espace apporteur (§14.7), historique et journal d'audit.
- Aucun multiniveau (pas de parrain, aucune activité de recrutement). Programme fermé si la monétisation générale ou le module REFERRAL est coupé ; catégorie PARTNER = inscription validée.

Avant cela (même journée) : scénario PostgreSQL « abonné + module fermé » (687/687) et recette navigateur 3B réussie.

## 2. Fichiers modifiés
- Nouveaux : `migrations/104_apporteurs_affaires.sql`, `scripts/rollback/104_apporteurs_affaires_down.sql`, `server/lib/referral.js`, `server/services/referrals.js`, `test/apporteurs.test.js`, `test/apporteurs-pg.test.js`, `docs/CAHIER_APPORTEURS.md`.
- Modifiés : `server/services/index.js`, `server/services/monetization.js` (catégorie PARTNER), `server/routes/index.js` (routes `/referral/*`, `/me/referral`, `/staff/economy/referral*`, code à l'inscription).
- Docs : `ARCHITECTURE_MONETISATION.md` §12, `CAHIER_DES_CHARGES.md` §8 (décisions du 29/11), `SUIVI_EXECUTION.md`, cette fiche.

## 3. Vérifications
- `node --test test/apporteurs.test.js test/apporteurs-pg.test.js` — réussis (4 + 1 test de 11 étapes).
- `npm test` avec `DATABASE_URL_TEST` (PostgreSQL 16 local) — 692 réussis, 0 échec, 0 ignoré.
- Non exécuté : GitHub Actions, navigateur (aucun écran encore), production.

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Phase 4 : pièces justificatives = texte libre (aucun téléversement de fichier) ; rattachement automatique d'un prospect déclaré par téléphone seulement si le numéro est déjà sur un profil ; activités non vérifiées automatiquement (décision : validation manuelle). Écrans à faire.
- Précision à valider : « abonnement actif » = Premium en cours (`premium_until`), y compris un Premium accordé à la main ; une annonce au-delà du quota n'est possible que s'il reste un crédit libre (crédits des abonnements avec annonces incluses, ou crédits d'une formule de publication déjà payée). Un abonné sans crédit libre voit toujours le message de plafond.
- Choix de conception 3B restants non validés : période à partir de la validation, retour dans le quota après la période, crédit gardé si refus.
- Mise à la une = une annonce par achat ; champ vide = comportement d'avant : non validés explicitement.
- La prolongation gratuite existante (30 jours) s'applique aussi aux annonces payées ; le texte du formulaire annonce « 45 jours sans date de fin » même pour une annonce payée.
- Constaté, non modifié : le plafond ne compte pas les annonces programmées et n'est pas revérifié au renvoi ou à la prolongation ; deux envois simultanés peuvent passer sur la dernière place gratuite.
- Paiement des commandes en XOF seulement. Abonnements : avantages agences (§5.2) et états « Suspendu », « Résilié », « Expirant prochainement » non gérés. Emplacements de sponsoring (§6.2) non gérés.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6 ; `docs/` des écarts d'annonces expirées (PR #29).

## 5. Prochaine tâche exacte
Phase 4, écrans :
1. Owner Center → Gestion économique → « Apporteurs » (`public/js/owner/v-economy.js`) : réglages (validité, règlement), barème (montant, activation confirmée), inscriptions (valider/refuser/suspendre/rétablir avec motif), commissions (valider/bloquer/refuser), contestations.
2. Site : page `#/apporteur` (inscription avec règlement, puis espace §14.7 : code, lien, compteurs, commissions, déclarer un prospect ou une activité, contester) ; capture de `?ref=` (stockage local, envoi `referralCode` à l'inscription).
3. `npm run stamp-sw`, tests, recette navigateur (ordinateur, mobile, clair/sombre).

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `docs/CAHIER_APPORTEURS.md` ; `ARCHITECTURE_MONETISATION.md` §12.
3. `server/services/referrals.js` (API) ; `public/js/owner/v-economy.js` et `public/js/pages/formules.js` (modèles d'écrans).

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`git fetch`, `main` et la branche). Mettre cette fiche à jour à chaque tâche.
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 105. Retours arrière du plus récent au plus ancien : 104, 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation. Ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
- Questions au propriétaire : toujours sous forme de formulaire à choix avec des réponses suggérées.
