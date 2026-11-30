# Fiche tâche

- ID : TASK-011
- Titre : TASK-002 lot 3 : moteur de répartition des revenus (cahier d'ordonnance §21)
- Statut : étape 1 `FUSIONNÉE` (PR n°59, correctifs PR n°60) ; étape 2 `FUSIONNÉE` (migration 107, PR n°62, commit de fusion `e4fba2d`) ; étape 3 `FUSIONNÉE` (service et écriture au journal, branche `feature/task-011-etape3-service`) ; étape 4 `FUSIONNÉE` (routes et écran, branche `feature/task-011-etape4-ecran`) ; TASK-011 terminée
- Agent actif : aucun
- Préparation : Claude Code, 2026-11-29 (formulaire « Fiche À PROPOSER »). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Autorisation d'exécution : étape 1 accordée (« CONTINUER TASK-011 étape 1 », 2026-11-29, niveau A, sans migration). Étape 2 accordée puis fusionnée (voir `APPROVALS.md`, « TASK-011 étape 2 ») ; étape 3 accordée (« je vous autorise l'étape 3 », 2026-11-30, niveau A, sans migration) ; étape 4 accordée (« j'autorise l'étape 4 », 2026-11-30, niveau A, sans migration). Rappel historique : l'étape 2 (migration 107) est de niveau C : accord explicite du propriétaire, fusion par lui, sauvegarde ou branche Neon avant déploiement.

## Objectif
Répartir chaque encaissement entre IKA SÔ et un ou plusieurs bénéficiaires (partenaire, agence, tiers), selon des règles configurables, figées au moment de la transaction, et écrire le résultat dans le journal financier en ajout seul. Exemple du cahier : commission de 10 000 FCFA, IKA SÔ 60 % = 6 000, partenaire 40 % = 4 000.

## Exigences du cahier (§21, rappel exact)
Montant fixe ; pourcentage ; plusieurs bénéficiaires ; priorité des règles ; plafond ; seuil ; conditions de déclenchement ; arrondi ; devise ; annulation ; remboursement. Règles enregistrées au moment de la transaction (aucun effet rétroactif). Somme des parts ≤ montant à répartir. Écarts d'arrondi traités de manière déterministe. Liés : §20 (le solde du portefeuille provient du journal ; aucune modification directe d'un solde), §24 (multidevise, aucune somme entre devises).

## Contexte vérifié (2026-11-29, branche principale `b2c5472`)
- Journal `ika_financial_entries` (migration 106) : ajout seul (déclencheurs), types déjà prévus `PLATFORM_REVENUE`, `PARTNER_COMMISSION`, `AGENCY_COMMISSION`, `THIRD_PARTY_DUE`, `ADJUSTMENT` ; champ `beneficiary` (`IKA` ou identifiant) ; `reverses_id` ; encaissement `COLLECTION` et `REFUND` écrits par déclencheur sur `ika_payments`.
- Lecture du journal et écran Owner Center : TASK-008, `VÉRIFIÉE`.
- Commissions des apporteurs (migrations 104 et 105) : barème copié dans `rate_snapshot` au moment de l'apport, validation manuelle par l'équipe, statuts `PENDING` / `VALIDATED` / `BLOCKED` / `CANCELLED`. Elles ne passent pas encore par le journal (lot 4 prévu).
- Dernière migration : 107 (`migrations/107_repartition_revenus.sql`, PR n°62). Prochaine libre : 108, à revérifier avant de la nommer.
- Toute monétisation est désactivée par défaut ; chaque fonctionnalité a son propre interrupteur (règle du propriétaire).

## Proposition de découpage (chaque étape en PR distincte)
1. **Règles pures, sans migration** (`server/lib/split-rules.js` + tests) : calcul d'une répartition à partir d'un montant entier (plus petite unité), d'une devise et d'une liste de règles ; pourcentage en points de base (1/100 de %), fixe, plafond, seuil, priorité, conditions ; arrondi déterministe ; refus si somme > montant ; aucune lecture de base.
2. **Migration 107, additive** : `ika_split_rules` (règles versionnées : une version utilisée n'est plus modifiable, on en crée une nouvelle) et `ika_split_allocations` (copie figée des règles appliquées et du résultat, par encaissement). Script de retour arrière `scripts/rollback/107_*_down.sql`, à placer avant 106 dans l'ordre des retours arrière. Interrupteur dédié, désactivé par défaut.
3. **Service et écriture au journal** : à l'encaissement confirmé, si l'interrupteur est actif et qu'une règle s'applique, écriture des parts dans le journal (une ligne par bénéficiaire, même devise, `reverses_id` vers rien, origine `SPLIT` à ajouter) ; au remboursement, écritures inverses proportionnelles liées par `reverses_id`. Idempotent (un encaissement n'est réparti qu'une fois). Tests PostgreSQL.
4. **Écran Owner Center** « Règles de répartition » (Superadmin) : création de versions, simulation sur un montant, historique ; affichage des parts dans le journal.

## Décisions du propriétaire (formulaire du 2026-11-29, vers 21h40 UTC)
1) restes d'arrondi à IKA SÔ ; 2) répartition sur le montant brut ; 3) remboursement : parts reprises au prorata ; 4) parts affichées en ventilation à part, totaux du journal calculés sur encaissements et remboursements ; 5) commissions d'apporteurs : circuit propre, journal au lot 4 ; 6) aucun produit activé par défaut, activation produit par produit par le Superadmin.

## Questions posées (historique)
1. **Arrondi** : proposition = parts calculées à l'unité inférieure, le reste (au plus quelques unités) revient à IKA SÔ. Autre choix : au bénéficiaire de plus haute priorité.
2. **Base de la répartition** : le montant encaissé brut, ou le montant après frais du fournisseur de paiement (`PROVIDER_FEE`, non alimenté aujourd'hui) ?
3. **Remboursement** : reprendre les parts de chaque bénéficiaire au prorata (proposition), ou faire supporter tout le remboursement par IKA SÔ si la part du bénéficiaire a déjà été versée ?
4. **Totaux du journal** : les parts ventilent un encaissement déjà compté. Proposition : les totaux « entrées / sorties / net » restent calculés sur les encaissements et remboursements, et la ventilation s'affiche à part (sinon double comptage). À confirmer.
5. **Lien avec les apporteurs** : la commission d'apporteur (barème des migrations 104-105, validation manuelle) reste-t-elle son propre circuit (lot 4), ou devient-elle une règle de répartition ?
6. **Premier périmètre** : quels produits ou modules activer en premier (proposition : aucun par défaut ; activation produit par produit) ?

## Critères d'acceptation (proposés)
- [ ] Exemple du cahier reproduit (10 000 → 6 000 / 4 000) et cas limites : plafond, seuil, fixe + pourcentage, priorité, somme > montant refusée, arrondi déterministe (mêmes entrées → mêmes parts).
- [ ] Modifier une règle ne change aucune répartition déjà enregistrée (test).
- [ ] Remboursement : parts inversées selon la décision n°3, jamais de modification d'une écriture existante.
- [ ] Interrupteur désactivé par défaut : sans action du Superadmin, aucune écriture de répartition.
- [ ] Une seule répartition par encaissement, même en cas de webhook rejoué.
- [ ] Multidevise : aucune somme entre devises.
- [ ] `npm test` vert ; migration appliquée puis retour arrière puis réappliquée sur PostgreSQL 16 local ; recette navigateur de l'écran.

## Hors périmètre
Portefeuilles et soldes (lot 4), retraits et versements (lot 5), transactions immobilières (lot 6), tout paiement réel, `ci.yml`, production, Neon, Render.

## Risques
- La migration s'applique au démarrage du serveur : sauvegarde ou branche Neon avant déploiement.
- Paiements en XOF seulement aujourd'hui : le multidevise est testé, pas exercé en réel.

## Prochaine action exacte
Questions tranchées (voir « Décisions du propriétaire »). Étape 1 faite (`server/lib/split-rules.js`, `test/split-rules.test.js`, `npm test` 739/739 en local). Étape 2 fusionnée (PR n°62) ; vérification après fusion (Claude Code, 2026-11-30) : `npm test` 743/743 sur PostgreSQL 16 local au commit de fusion `e4fba2d`, `stamp-sw:check` à jour ; 2 contrôles `test` réussis sur la PR n°62. Migration 107 en production : non vérifiée (si l'Auto-Deploy de Render est actif, elle s'applique au démarrage du serveur ; sauvegarde ou branche Neon à confirmer par le propriétaire). Étape 3 faite : `server/services/revenue-split.js` branché sur la confirmation et le remboursement des commandes, totaux du journal sans double comptage, doublons normalisés, versions activées sans chevauchement, test `test/revenue-split-pg.test.js` ; `npm test` 745/745 sur PostgreSQL 16 local, `stamp-sw:check` à jour. Limites : toutes les parts des bénéficiaires sont écrites en `PARTNER_COMMISSION` (la règle n'a pas de type de bénéficiaire ; distinguer agence ou tiers demanderait une migration 108) ; seuls les paiements de commandes sont répartis (pas les anciens paiements Premium) ; règles gérées par le service seulement, sans route ni écran (étape 4). Étape 4 faite : routes `/api/staff/economy/split` (permission « economie.commissions », actions inscrites au journal d'audit), écran Owner Center « Règles de répartition » (interrupteur, versions, activation, simulation), ventilation dans l'écran du journal ; `npm test` 750/750 sur PostgreSQL 16 local, `stamp-sw:check` à jour ; recette navigateur (base jetable) : création, simulation 10 000 → 4 000 / 6 000, activation, interrupteur ; débordement 0 en clair, sombre, ordinateur et mobile ; 0 erreur console. Production non vérifiée. Aucun code de l'étape 2 avant cela. Correction : une version antérieure de cette fiche indiquait à tort « niveau C » pour l'étape 1, qui est de niveau A (aucune migration).
