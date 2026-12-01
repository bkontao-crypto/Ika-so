# Retraits des apporteurs (Phase 5, lot 5, TASK-014)

Cahier d'ordonnance §20.1, §3.4, §18 à §20, §26. Fiche : `AI_CONTROL/03_TASKS/TASK-014_RETRAITS.md`.

Un retrait est le **suivi du paiement d'une somme due**, pas un service bancaire. Le portefeuille n'est ni un compte bancaire ni de la monnaie électronique.

## État : étapes 1 à 4 fusionnées ; retraits toujours désactivés par défaut
- **Étape 4 fusionnée (PR n°92)** : PayDunya PUSH est intégré pour Orange Money Mali uniquement en XOF ; Wave et Moov restent manuels. La CI finale n°1191 valide 813/813 tests. Aucun appel fournisseur, paiement réel, test navigateur ni déploiement n'a été réalisé.
- **Étape 2 livrée derrière interrupteur** : vérification du moyen de paiement, validation, seconde validation du Superadmin au-dessus du seuil, rejet, exécution manuelle avec référence obligatoire, écriture `PAYOUT` négative liée, frais `PROVIDER_FEE` séparés et régularisation par écriture liée en cas d'échec. Aucun appel fournisseur : le mode API reste à l'étape 4.
- **Coupé par défaut** : réglage `payouts` de `ika_superadmin_settings` absent = aucune demande ni moyen de paiement enregistrable. Rien ne s'ouvre seul après migration, redémarrage ou nouvelle installation.
- **Avant d'ouvrir les retraits** (décisions du propriétaire du 01/12/2026) : confirmation réglementaire au Mali par un comptable ou un juriste, et reprise des commissions exécutée (`docs/REPRISE_COMMISSIONS_JOURNAL.md`), sinon les soldes sont incomplets.

## Étape 2 — validation et exécution manuelle (migration 110, additive)

- Colonnes ajoutées à `ika_payout_requests` : approbations, seconde approbation, référence de transaction, frais, auteur/date de paiement et d'échec, note de décision.
- Colonnes ajoutées à `ika_financial_entries` : `payout_request_id` et `payout_seq`, avec contraintes de type/signe et unicité par demande et rang.
- Rang 1 : versement `PAYOUT` négatif ; rang 2 : régularisation positive liée au versement ; rang 3 : frais `PROVIDER_FEE` négatifs absorbés par IKA SÔ.
- Seconde approbation par une personne différente de la première, garantie aussi par contrainte SQL.
- Référence unique par opérateur et par nature (essai/réel), insensible à la casse.
- Interrupteur `payout_manual` absent/coupé par défaut ; il ne suffit pas seul : l'interrupteur général `payouts` doit aussi être activé. Le mode fournisseur reste désactivé.
- Routes équipe : `POST /api/staff/economy/payouts/methods/:partnerId/verify`, `GET /api/staff/economy/payouts/:id/history`, `POST /api/staff/economy/payouts/:id/approve`, `/second-approve`, `/reject`, `/execute` et `/fail`. Les décisions sont confirmées, autorisées et auditées côté service.
- Retour arrière : `scripts/rollback/110_retraits_validation_execution_down.sql`, **avant** le retour arrière de la 109 ; il refuse de retirer les liens si des écritures financières sont encore associées ou si des demandes ont été payées/échouées après paiement.
- PR n°83 et n°85 fusionnées ; CI des deux PR et de `main` réussie. Aucun paiement réel, déploiement ni ouverture en production vérifiés.

## Données (migrations 109 et 110, additives)
| Table | Rôle |
|---|---|
| `ika_payout_methods` | Un moyen de paiement par apporteur : `ORANGE_MONEY`, `WAVE` ou `MOOV_MONEY`, numéro au format international, nom du titulaire, statut `PENDING` / `VERIFIED` / `REJECTED`. Clé étrangère en cascade vers `ika_referral_partners` : la suppression d'un compte efface le numéro. |
| `ika_payout_requests` | Demandes : référence `RT-AAAA-nnnnnnnn`, montant entier (plus petite unité de la devise), devise, `test` (solde d'essai, fournisseur `fake`), statut, copie du moyen de paiement au moment de la demande. Sans clé étrangère (trace financière qui survit à la suppression d'un compte). |
| `ika_payout_events` | Historique en **ajout seul** (mise à jour, suppression et vidage refusés par la base) : moyen enregistré ou changé, demande créée, annulée. |

Statuts : `REQUESTED` et `APPROVED` sont **ouverts** (ils réservent le solde) ; `REJECTED`, `CANCELLED`, `PAID`, `FAILED` sont clos (`closed_at` renseigné, contrôlé par la base). À l'étape 1, les statuts produits étaient `REQUESTED` et `CANCELLED` ; l'étape 2 ajoute `APPROVED`, `REJECTED`, `PAID` et `FAILED`.

Retour arrière : `scripts/rollback/110_retraits_validation_execution_down.sql` avant `scripts/rollback/109_demandes_retrait_down.sql`, puis avant 108 et 104 ; chaque script possède ses propres garde-fous.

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
| `GET /api/staff/economy/payouts/settings` | `economie.retraits` | `{ enabled, limits, manual, provider, providerConfigured }` |
| `PUT /api/staff/economy/payouts/settings/switch` | `economie.modules` (Superadmin, non délégable) | `{ enabled, confirm: true }`, journal d'audit `PAYOUTS_ENABLED` / `PAYOUTS_DISABLED` |
| `PUT /api/staff/economy/payouts/settings/limits/:currency` | `economie.modules` | `{ min, max, secondApproval, confirm: true }`, audit `PAYOUT_LIMITS` (avant et après) |

`economie.retraits` existait déjà (migration 098, « Valider les retraits », délégable). Les interrupteurs `payout_manual` et `payout_provider` restent `false` par défaut. Le réglage `payout_provider` est géré à l'étape 4.

## Étape 4 — API fournisseur PayDunya (fusionnée par PR n°92, 2026-12-01)

### Périmètre autorisé
- Fournisseur retenu : PayDunya PUSH.
- Automatique : **Orange Money Mali uniquement**, mode `orange-money-mali`, devise XOF, numéro malien `+223XXXXXXXX`.
- Wave et Moov Money restent en exécution manuelle hors plateforme.
- Le fournisseur n'est pas considéré comme opérationnel tant que les tests réels supervisés ne sont pas réalisés et consignés.

### Cycle de déboursement
1. Le personnel déclenche une demande déjà validée, après seconde validation éventuelle.
2. Le serveur crée une facture de déboursement PayDunya et conserve le jeton retourné.
3. Le serveur soumet le jeton avec la référence IKA SÔ.
4. Le serveur interroge `Check Status`. Les callbacks sont authentifiés par comparaison constante du SHA-512 du Master Key, puis le serveur interroge à nouveau PayDunya ; le contenu du callback seul n'est jamais considéré comme preuve de paiement.
5. Seul `SUCCESS` confirmé, avec montant exact en XOF, peut créer l'écriture `PAYOUT` et les frais `PROVIDER_FEE` dans la même transaction SQL. `CREATED`, `PENDING` et `UNKNOWN` ne débitent jamais le portefeuille. `FAILED` confirmé clôt la demande sans écriture de paiement.
6. Une tentative existante ne peut pas être relancée aveuglément. En cas de timeout ou d'état ambigu, le jeton est conservé et le statut doit être rapproché.

### Sécurité et configuration
- Interrupteurs `payouts` et `payout_provider` coupés par défaut ; l'ouverture du mode fournisseur exige une configuration PayDunya complète et une confirmation du Superadmin.
- Variables : `PAYDUNYA_PAYOUT_MASTER_KEY`, `PAYDUNYA_PAYOUT_PRIVATE_KEY`, `PAYDUNYA_PAYOUT_TOKEN`, `PUBLIC_URL` en HTTPS, `PAYDUNYA_PAYOUT_MODE=live` et facultativement `PAYDUNYA_PAYOUT_API_BASE_URL`. Aucun secret n'est versionné.
- `PAYDUNYA_PAYOUT_MODE` est indépendant de `PAYDUNYA_MODE` (paiements entrants). En mode test, l'URL de déboursement reste vide.
- La documentation publique consultée documente le mode `orange-money-mali` et les endpoints v2 de production, mais ne décrit pas clairement de sandbox v2 pour l'API PUSH. Aucun test externe ni paiement réel n'est donc lancé par cette tâche.
- Migration additive 111 : jeton, statut, identifiants de transaction, frais et horodatages fournisseur ; interrupteur non inséré. Retour arrière : `scripts/rollback/111_paydunya_payouts_down.sql`, refusé si une opération fournisseur existe.

### Routes ajoutées
| Méthode et chemin | Droit | Effet |
|---|---|---|
| `PUT /api/staff/economy/payouts/settings/provider` | `economie.modules` | Ouvre/ferme le mode PayDunya avec confirmation et audit |
| `POST /api/staff/economy/payouts/:id/provider-execute` | `economie.retraits` | Initie et soumet le déboursement éligible |
| `POST /api/staff/economy/payouts/:id/provider-check` | `economie.retraits` | Interroge le statut sans créer un nouvel ordre |
| `POST /api/webhooks/paydunya/payouts` | callback public authentifié | Vérifie le hash, puis déclenche un Check Status serveur |

## Tests
CI GitHub PR n°92 : workflow n°1180 réussi sur le SHA de code `5bd7378a85f8f17432b5b0fc6ca65e20509aaa3b`, puis workflow n°1191 réussi sur le HEAD final `bfb20c38062e58f244fcde0acce1e9cadaac7556` après les mises à jour documentaires. Sur le workflow n°1191 : `npm ci`, `npm run stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré. PR n°92 fusionnée le 2026-12-01 à 05:43 UTC, commit `496fa62a5bbc87afcc34cba0605f3f83a59833ee`. Aucun appel réel à PayDunya ; la fusion ne vaut pas validation opérationnelle du fournisseur. `test/paydunya-payouts.test.js`, `test/paydunya-payout-config.test.js`, `test/paydunya-payout-service.test.js`, `test/paydunya-payout-ui.test.js` couvrent le client et les garde-fous simulés.

`test/payout-rules.test.js` (règles pures) et `test/payouts-pg.test.js` (PostgreSQL et Express réels) : coupé par défaut, droits, délégation sans l'interrupteur, confirmation et audit, moyen de paiement, seuils, solde par devise et essai/réel, doublon, cinq demandes simultanées (une seule passe), annulation, apporteur suspendu, aucune écriture au journal, historique en ajout seul, contraintes de la base.
