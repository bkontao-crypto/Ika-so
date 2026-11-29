# Fiche tâche

- ID : TASK-008
- Titre : TASK-002 lot 2 : lecture du journal financier et écran Owner Center (sans migration)
- Statut : `À PROPOSER` (en attente d'autorisation de l'utilisateur)
- Agent actif : aucun
- Date de début : non commencée
- Branche : à créer (`feature/task-008-journal-lecture` proposée)
- PR : aucune
- Autorisation explicite (référence/date) : aucune pour l'exécution. Niveau proposé : A (aucune migration, aucun workflow) ; l'utilisateur fusionne, sauf accord de niveau B donné pour cette tâche. Seule la préparation de cette fiche est autorisée (voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`).
- Périmètre autorisé : néant tant qu'aucune autorisation n'est donnée. Périmètre proposé ci-dessous.

## Objectif
Rendre le journal financier (migration 106, lot 1) consultable par l'équipe habilitée, en lecture seule, avec des totaux par devise. Ce lot ne fait bouger aucun argent : il permet de vérifier les écritures du lot 1 sur de vrais paiements avant d'ajouter la répartition, le portefeuille et les retraits (cahier d'ordonnance §20 : le solde doit provenir du journal).

## Contexte vérifié (2026-11-29)
- PR n°49 fusionnée le 2026-11-29 à 20h04 UTC : table `ika_financial_entries` en ajout seul, déclencheur sur `ika_payments` (écritures `COLLECTION` à l'encaissement, `REFUND` au remboursement), reprise de l'historique. Deux contrôles `test` réussis sur la PR. Application de la migration 106 en production : non vérifiée.
- Colonnes utiles : `reference`, `entry_type`, `amount` (entier signé, plus petite unité), `currency`, `origin` (`PAYMENT`, `BACKFILL`, `MANUAL`), `payment_id`, `order_id`, `payer_id`, `beneficiary`, `provider` (`fake` = essai), `provider_ref`, `author`, `justification`, `reverses_id`, `occurred_at`, `created_at`.
- Index existants : `(occurred_at desc, id desc)`, `(payment_id, entry_type)` unique partiel, `order_id` partiel. Aucun index sur `entry_type`, `currency` ni `beneficiary`.
- Permission `economie.revenus` : déjà créée (migration 098, `ECONOMY_PERMISSIONS` dans `server/lib/permissions.js`), accordée au SUPERADMIN et délégable. Aucune nouvelle permission nécessaire.
- Cahier d'ordonnance : §19 (journal), §20 (soldes issus du journal), §22 (rubrique « Gestion économique » du Owner Center), §24 (aucune addition de devises différentes), §26 (permissions côté serveur).
- Limite connue du lot 1 : `provider_ref` d'une écriture `REFUND` peut être vide si l'équipe saisit le remboursement avant la confirmation du fournisseur ; la référence reste dans `ika_payments.refund_ref`, reliée par `payment_id`. L'écran doit afficher « non renseignée » et non masquer le champ.
- Les tests d'intégration PostgreSQL du dépôt suivent un modèle commun (voir `test/orders-pg.test.js`) : base d'essai créée, fermeture des connexions puis suppression sans `force`.
- Un test existant impose que toute route `/staff/*` réponde 401 sans connexion et porte une garde de rôle.
- **Non vérifié, à lire au démarrage** : structure des écrans du Owner Center (`public/js/owner/`), conventions de nommage des services et routes économiques, plafonds de pagination déjà utilisés, état de `main` au démarrage.

## Périmètre proposé
1. **Service** de lecture du journal : liste paginée et totaux. Contrôle de `economie.revenus` côté service, comme les autres services économiques.
2. **Routes en lecture seule** sous `/api/staff/economy/` (liste et totaux). Aucune route d'écriture.
3. **Filtres** : type d'écriture, devise, période (`occurred_at`), paiement, commande, origine. Pagination par curseur sur `(occurred_at, id)`, taille plafonnée.
4. **Totaux par devise et par type** (entrées, sorties, net). Jamais de total qui mélange des devises (§24). Montants renvoyés comme entiers de la plus petite unité ; affichage selon la devise.
5. **Écran « Journal financier »** dans la rubrique « Gestion économique » du Owner Center, avec les composants et la navigation existants. Mention visible « Essai » pour `provider = fake`. État vide honnête, aucun chiffre fictif. Mode clair, mode sombre, mobile.

## Hors périmètre
Écriture ou ajustement manuel du journal, export, répartition (§21), commissions et portefeuille, retraits, transactions immobilières, toute migration (y compris un index supplémentaire), `ci.yml`, production, Neon, Render.

## Critères d'acceptation
- [ ] Sans connexion : 401 ; membre sans `economie.revenus` : 403 ; avec la permission déléguée : 200.
- [ ] Aucune route ni écran ne permet de modifier ou supprimer une écriture.
- [ ] Les totaux sont séparés par devise ; une écriture d'une autre devise ne change pas le total XOF (test).
- [ ] Filtres et pagination vérifiés sur PostgreSQL : pas de doublon ni d'oubli d'une page à l'autre.
- [ ] Les écritures `fake` sont signalées comme essai à l'écran.
- [ ] Écran correct en clair et en sombre, sur ordinateur et sur mobile, sans script ni style en ligne (CSP).
- [ ] `npm test` complet réussi ; `npm run stamp-sw` puis `stamp-sw:check` à jour.

## Fichiers probablement concernés (à confirmer)
Nouveau service du journal et son branchement dans `server/services/index.js` ; routes staff économiques dans `server/routes/` ; nouvelle vue et navigation dans `public/js/owner/` ; feuille de style existante du Owner Center ; nouveau test PostgreSQL et test statique de la vue dans `test/` ; `docs/` (une page courte sur le journal) ; `ARCHITECTURE_MONETISATION.md`.

## Risques et précautions
- Données financières : réservées au personnel habilité, garde côté serveur uniquement (jamais seulement côté écran).
- Performance : la liste s'appuie sur l'index `(occurred_at, id)`. Les filtres par type ou devise n'ont pas d'index : acceptable tant que le journal est petit ; si la lenteur apparaît, proposer un index dans un lot à part (migration, niveau C).
- Entiers : `amount` est un `bigint` ; vérifier la conversion côté serveur (valeurs sûres en JavaScript) avant de renvoyer les totaux.
- Ne jamais présenter un paiement d'essai comme réel ; ne jamais afficher d'écriture `BACKFILL` comme un événement survenu à la date de la reprise (afficher `occurred_at`).
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.

## Étapes
- [ ] Verrou : lire `LIVE.md` et `CURRENT_TASK.md`, vérifier PR ouvertes et commits des 24 h, consigner l'autorisation.
- [ ] Lire les conventions du Owner Center et des services économiques.
- [ ] Service et routes de lecture, avec test PostgreSQL (droits, filtres, pagination, totaux par devise).
- [ ] Écran du Owner Center et test statique.
- [ ] `stamp-sw`, suite complète, PR et contrôle `test`.

## Résultats de tests
| Commande | Résultat | Date | Notes |
|---|---|---|---|
| (aucune) | non exécuté | 2026-11-29 | fiche de préparation, aucun code |

## Terminé et vérifié
Rien : fiche de préparation seulement.

## Reste à faire
Tout le périmètre ci-dessus.

## Lots suivants de la Phase 5 (à proposer séparément, dans cet ordre)
- Lot 3 : moteur de répartition (§21), règles figées à la transaction, arrondis déterministes. Migration, niveau C.
- Lot 4 : commissions partenaires vers le journal (`PARTNER_COMMISSION`, somme due à un tiers) et portefeuille en lecture seule.
- Lot 5 : retraits, désactivés par défaut.
- Lot 6 : commissions sur locations et ventes (§7 et §8), après décisions métier du propriétaire.

## Prochaine action exacte
Sur autorisation de l'utilisateur (« CORRIGER TASK-008 » ou « CONTINUER TASK-008 ») : prendre le verrou, créer la branche de tâche depuis `main` et lire les conventions du Owner Center.
