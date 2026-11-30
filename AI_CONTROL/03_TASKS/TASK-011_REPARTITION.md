# Fiche tâche

- ID : TASK-011
- Titre : TASK-002 lot 3 : moteur de répartition des revenus (cahier d'ordonnance §21)
- Statut : étape 1 `FUSIONNÉE` (règles pures) ; étape 2 `FUSIONNÉE` (migration 107, PR n°62, commit `e4fba2d`) ; étape 3 `EN ATTENTE D'APPROBATION` (migration 108, service, branchement, tests ; branche `feature/task-011-service-repartition`) ; étape 4 `À PROPOSER`
- Agent actif : aucun (voir `CURRENT_TASK.md`)
- Préparation : Claude Code, 2026-11-29 (formulaire « Fiche À PROPOSER »). Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`.
- Autorisation d'exécution : étape 1 (niveau A) ; étape 2 (niveau C, fusionnée par l'agent sur demande explicite le 2026-11-30) ; étape 3 : « Fusionne toi meme et commencez l'étape 3 » (2026-11-30), traitée en niveau C par prudence, y compris la migration 108 choisie par le propriétaire. Étape 4 : **non accordée**.

## Objectif
Répartir chaque encaissement entre IKA SÔ et un ou plusieurs bénéficiaires (partenaire, agence, tiers), selon des règles configurables, figées au moment de la transaction, et écrire le résultat dans le journal financier en ajout seul. Exemple du cahier : commission de 10 000 FCFA, IKA SÔ 60 % = 6 000, partenaire 40 % = 4 000.

## Exigences du cahier (§21, rappel exact)
Montant fixe ; pourcentage ; plusieurs bénéficiaires ; priorité des règles ; plafond ; seuil ; conditions de déclenchement ; arrondi ; devise ; annulation ; remboursement. Règles enregistrées au moment de la transaction (aucun effet rétroactif). Somme des parts ≤ montant à répartir. Écarts d'arrondi traités de manière déterministe. Liés : §20 (le solde du portefeuille provient du journal ; aucune modification directe d'un solde), §24 (multidevise, aucune somme entre devises).

## Contexte vérifié (2026-11-30, branche principale `e4fba2d` puis branche de l'étape 3)
- Journal `ika_financial_entries` (migration 106) : ajout seul (déclencheurs), types prévus `PLATFORM_REVENUE`, `PARTNER_COMMISSION`, `AGENCY_COMMISSION`, `THIRD_PARTY_DUE`, `ADJUSTMENT` ; champ `beneficiary` (`IKA` ou identifiant) ; `reverses_id` ; encaissement `COLLECTION` et `REFUND` écrits par déclencheur sur `ika_payments`.
- Lecture du journal et écran Owner Center : TASK-008, `VÉRIFIÉE`.
- Commissions des apporteurs (migrations 104 et 105) : circuit propre, hors de ce lot.
- Dernière migration : 108 sur la branche de l'étape 3 (107 sur `main`). Prochaine libre : 109 (à revérifier).
- Toute monétisation est désactivée par défaut ; chaque fonctionnalité a son propre interrupteur (règle du propriétaire).

## Découpage (chaque étape en PR distincte)
1. **Règles pures** (`server/lib/split-rules.js`) : fait.
2. **Migration 107** (`ika_split_rules`, `ika_split_allocations`) : fait.
3. **Service et écriture au journal** : voir « Étape 3 réalisée » ci-dessous.
4. **Écran Owner Center** « Règles de répartition » (Superadmin) : création de versions, simulation sur un montant, historique, interrupteur, affichage de la ventilation ; rejeu des paiements non répartis (méthode `replay` du service, pas encore exposée).

## Étape 3 réalisée (à vérifier par le contrôle `test` de la PR)
- **Migration 108** (additive) : colonne `beneficiary_type` (`PARTNER`, `AGENCY`, `THIRD_PARTY`, défaut `THIRD_PARTY`) sur `ika_split_rules` ; fonction de garde remplacée pour figer aussi ce champ. Retour arrière `scripts/rollback/108_repartition_type_beneficiaire_down.sql`, à lancer avant celui de la 107.
- **Service** `server/services/revenue-split.js`, branché sans modifier `payments.js` : `services/index.js` enveloppe `payments.setOrderHooks` avant `createOrders`. À l'encaissement confirmé (`onPaid`, une fois par paiement), chaque ligne de commande est répartie avec les seules règles qui la concernent (produit, module, pays), puis les parts d'un même bénéficiaire sont additionnées. Écritures `ika_financial_entries` d'origine `SPLIT` : `PLATFORM_REVENUE` (IKA) et une écriture par bénéficiaire (`PARTNER_COMMISSION`, `AGENCY_COMMISSION` ou `THIRD_PARTY_DUE`). Une ligne `ika_split_allocations` par paiement (index unique) donne l'idempotence.
- **Condition d'activité** : réglage Superadmin `revenue_split` = `{ "enabled": true }` ET au moins une règle active qui s'applique. Sinon rien n'est écrit. Aucun écran pour le régler avant l'étape 4 (insertion directe dans `ika_superadmin_settings`).
- **Remboursement** (`onRefunded`) : chaque écriture `SPLIT` est reprise par une écriture inverse liée (`reverses_id`). Le webhook ignore déjà les remboursements partiels : la reprise est donc complète (équivalent exact du prorata à 100 %).
- **Échec** (décision du 2026-11-30) : une répartition qui échoue ne bloque jamais le paiement. Point de reprise SQL, retour au point, erreur tracée dans le journal d'audit (`SPLIT_FAILED` ou `SPLIT_REVERSE_FAILED`), le paiement continue. Reprise ensuite par `replay(paymentId)`.
- **Journal** (`financial-journal.js`) : origine `SPLIT` filtrable ; totaux sans les écritures `SPLIT`, sauf si l'origine `SPLIT` est demandée expressément (décision 4).
- **Test** `test/repartition-pg.test.js` : réglage éteint, parts et types, webhook rejoué, ventilation à part, règle modifiée ensuite, remboursement, échec sans blocage et trace, reprise, journal intouchable.
- **Limites connues** : conditions `categories` des règles non évaluées (catégorie inconnue ici : une règle qui en porte ne se déclenche pas) ; une commande dont les lignes ne totalisent pas le montant encaissé n'est pas répartie (erreur tracée) ; commissions d'apporteurs hors circuit.

## Décisions du propriétaire (formulaire du 2026-11-29, vers 21h40 UTC)
1) restes d'arrondi à IKA SÔ ; 2) répartition sur le montant brut ; 3) remboursement : parts reprises au prorata ; 4) parts affichées en ventilation à part, totaux du journal calculés sur encaissements et remboursements ; 5) commissions d'apporteurs : circuit propre, journal au lot 4 ; 6) aucun produit activé par défaut, activation produit par produit par le Superadmin.
Étape 3 (2026-11-30) : type de bénéficiaire ajouté à la règle (migration 108) ; une répartition en échec ne bloque pas le paiement.

## Critères d'acceptation (proposés)
- [x] Exemple du cahier reproduit et cas limites (règles pures, étape 1).
- [ ] Modifier une règle ne change aucune répartition déjà enregistrée (test de l'étape 3, à lire sur le contrôle `test`).
- [ ] Remboursement : parts inversées, jamais de modification d'une écriture existante (idem).
- [ ] Interrupteur désactivé par défaut : aucune écriture de répartition (idem).
- [ ] Une seule répartition par encaissement, même en cas de webhook rejoué (idem).
- [x] Multidevise : aucune somme entre devises (règles pures).
- [ ] `npm test` vert ; migration 108 appliquée, retour arrière puis réapplication sur PostgreSQL 16 : **non exécuté par l'agent de cette session** (pas d'accès à PostgreSQL) ; seul le contrôle `test` de la PR fera foi.
- [ ] Recette navigateur de l'écran (étape 4).

## Hors périmètre
Portefeuilles et soldes (lot 4), retraits et versements (lot 5), transactions immobilières (lot 6), tout paiement réel, `ci.yml`, production, Neon, Render.

## Risques
- Les migrations 107 et 108 s'appliquent au démarrage du serveur : sauvegarde ou branche Neon avant déploiement.
- Chemin d'argent : le branchement agit dans la transaction de confirmation du paiement ; le point de reprise isole une erreur de répartition, mais toute régression de ce branchement toucherait les encaissements.
- Paiements en XOF seulement aujourd'hui : le multidevise est testé, pas exercé en réel.

## Prochaine action exacte
Lire le contrôle `test` de la PR de l'étape 3 ; si réussi, le propriétaire fusionne (ou demande à l'agent de fusionner). Ensuite : autorisation de l'étape 4 (écran Owner Center).
