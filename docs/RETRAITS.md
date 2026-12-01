# Retraits des apporteurs (Phase 5, lot 5, TASK-014)

Cahier d'ordonnance §20.1, §3.4, §18 à §20, §26. Fiche : `AI_CONTROL/03_TASKS/TASK-014_RETRAITS.md`.

Un retrait est le **suivi du paiement d'une somme due**, pas un service bancaire. Le portefeuille n'est ni un compte bancaire ni de la monnaie électronique.

## État : étape 1 seulement (demandes et contrôle du solde)
- **Aucun versement, aucune écriture au journal financier.** La validation, l'exécution manuelle, l'écriture `PAYOUT` et les frais du fournisseur viendront à l'étape 2 ; les écrans à l'étape 3 ; le mode via l'API du fournisseur à l'étape 4.
- **Coupé par défaut** : réglage `payouts` de `ika_superadmin_settings` absent = aucune demande ni moyen de paiement enregistrable. Rien ne s'ouvre seul après migration, redémarrage ou nouvelle installation.
- **Avant d'ouvrir les retraits** (décisions du propriétaire du 01/12/2026) : confirmation réglementaire au Mali par un comptable ou un juriste, et reprise des commissions exécutée (`docs/REPRISE_COMMISSIONS_JOURNAL.md`), sinon les soldes sont incomplets.

## Données (migration 109, additive)
| Table | Rôle |
|---|---|
| `ika_payout_methods` | Un moyen de paiement par apporteur : `ORANGE_MONEY`, `WAVE` ou `MOOV_MONEY`, numéro au format international, nom du titulaire, statut `PENDING` / `VERIFIED` / `REJECTED`. Clé étrangère en cascade vers `ika_referral_partners` : la suppression d'un compte efface le numéro. |
| `ika_payout_requests` | Demandes : référence `RT-AAAA-nnnnnnnn`, montant entier (plus petite unité de la devise), devise, `test` (solde d'essai, fournisseur `fake`), statut, copie du moyen de paiement au moment de la demande. Sans clé étrangère (trace financière qui survit à la suppression d'un compte). |
| `ika_payout_events` | Historique en **ajout seul** (mise à jour, suppression et vidage refusés par la base) : moyen enregistré ou changé, demande créée, annulée. |

Statuts : `REQUESTED` et `APPROVED` sont **ouverts** (ils réservent le solde) ; `REJECTED`, `CANCELLED`, `PAID`, `FAILED` sont clos (`closed_at` renseigné, contrôlé par la base). À l'étape 1, seuls `REQUESTED` et `CANCELLED` sont produits.

Retour arrière : `scripts/rollback/109_demandes_retrait_down.sql`, **avant** celui de la 108 et avant celui de la 104 ; il refuse s'il reste des demandes ouvertes ou payées.

## Règles
- **Qui** : un apporteur inscrit au statut `ACTIVE`, pour lui-même. Un apporteur suspendu ne peut pas demander.
- **Solde réclamable** = disponible du journal (`PARTNER_COMMISSION` + `PAYOUT` du bénéficiaire) − demandes ouvertes, **par devise et par nature** (essai et réel jamais mélangés). Calcul et enregistrement dans une même transaction qui verrouille l'apporteur : deux demandes simultanées ne dépassent pas le solde.
- **Seuils** par devise (réglage `payout_limits`, posé par la migration : XOF minimum 5 000, maximum 200 000, seconde validation au-dessus de 100 000). Une devise sans seuils est refusée. Le seuil de seconde validation sera appliqué à l'étape 2.
- **Moyen de paiement** obligatoire avant toute demande ; refusé (`REJECTED`) = demande impossible. Un moyen en attente de vérification n'empêche pas la demande ; il empêchera le **versement** (étape 2 : vérification par l'équipe avant le premier retrait).
- **Changement** d'opérateur, de numéro ou de titulaire : retour en vérification ; refusé tant qu'une demande est ouverte (l'annuler d'abord).
- **Doublon** : une demande identique (même montant, devise, nature) en attente depuis moins de 60 secondes est refusée.
- **Annulation** : par l'apporteur, sa propre demande en `REQUESTED` seulement ; possible même retraits coupés.
- Limite : 30 écritures par minute et par compte sur les routes de l'apporteur.

## API
| Méthode et chemin | Droit | Effet |
|---|---|---|
| `GET /api/me/payouts` | apporteur (le sien) | interrupteur, seuils, opérateurs, moyen de paiement, soldes réclamables, 50 dernières demandes |
| `PUT /api/me/payouts/method` | apporteur, retraits ouverts | `{ operator, phone, holderName }` |
| `POST /api/me/payouts/requests` | apporteur `ACTIVE`, retraits ouverts | `{ amount, currency, test? }` → 201 |
| `POST /api/me/payouts/requests/:id/cancel` | apporteur (la sienne) | `{ note? }` |
| `GET /api/staff/economy/payouts?status=` | `economie.retraits` | 200 dernières demandes |
| `GET /api/staff/economy/payouts/settings` | `economie.retraits` | `{ enabled, limits, manual: false, provider: false }` |
| `PUT /api/staff/economy/payouts/settings/switch` | `economie.modules` (Superadmin, non délégable) | `{ enabled, confirm: true }`, journal d'audit `PAYOUTS_ENABLED` / `PAYOUTS_DISABLED` |
| `PUT /api/staff/economy/payouts/settings/limits/:currency` | `economie.modules` | `{ min, max, secondApproval, confirm: true }`, audit `PAYOUT_LIMITS` (avant et après) |

`economie.retraits` existait déjà (migration 098, « Valider les retraits », délégable). Les interrupteurs `payout_manual` et `payout_provider` viendront avec les étapes 2 et 4 (`manual` et `provider` restent `false` à l'étape 1).

## Tests
`test/payout-rules.test.js` (règles pures) et `test/payouts-pg.test.js` (PostgreSQL et Express réels) : coupé par défaut, droits, délégation sans l'interrupteur, confirmation et audit, moyen de paiement, seuils, solde par devise et essai/réel, doublon, cinq demandes simultanées (une seule passe), annulation, apporteur suspendu, aucune écriture au journal, historique en ajout seul, contraintes de la base.
