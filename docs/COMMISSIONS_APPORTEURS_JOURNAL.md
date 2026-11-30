# Commissions d'apporteurs au journal financier (TASK-012, étape 2)

Migration 108 · service `server/services/referral-journal.js` · test `test/referral-journal-pg.test.js`.

## Règle
Le solde d'une commission dans le journal vaut **son montant si elle est `VALIDATED`, 0 sinon**. À chaque changement de statut (décision de l'équipe, remboursement de la commande), `sync()` écrit seulement l'écart, **dans la même transaction** : une erreur annule la décision et l'écriture ensemble.

| Événement | Écriture |
|---|---|
| Validation (interrupteur ouvert) | `PARTNER_COMMISSION` positive, origine `REFERRAL`, bénéficiaire = identifiant du partenaire, rang impair |
| Blocage ou annulation après versement au solde | `PARTNER_COMMISSION` négative du même montant, liée (`reverses_id`) au dernier versement, rang pair |
| Commande remboursée | la commission est bloquée (existant) et reprise comme ci-dessus |
| Revalidation (`BLOCKED` → `VALIDATED`) | nouveau versement, rang suivant |

Aucune écriture existante n'est modifiée (journal en ajout seul). L'auteur est le membre de l'équipe qui décide, ou `system` pour un remboursement. Commission d'une commande payée en mode essai : l'écriture porte le fournisseur `fake` (signalée « Essai », jamais présentée comme réelle).

## Garde-fous de la base (migration 108)
- Colonnes facultatives `referral_commission_id`, `referral_seq` ajoutées à `ika_financial_entries` ; les lignes existantes ne changent pas.
- Index unique (commission, rang) : un double clic ou un rejeu ne peut pas produire deux versements.
- Contraintes : rang impair = montant positif sans lien ; rang pair = montant négatif lié ; seulement `PARTNER_COMMISSION` + `REFERRAL`.

## Interrupteur `referral_journal` (coupé par défaut)
- `GET /api/staff/economy/referral/journal` ; `PUT` même route avec `{ "enabled": true|false, "confirm": true }` ; permission `economie.commissions` ; tracé au journal d'audit (`REFERRAL_JOURNAL_ENABLED` / `_DISABLED`).
- Coupé : aucun **nouveau** versement au solde. Une **reprise** reste écrite si la commission a déjà un solde (sinon une commission bloquée resterait au solde).
- Aucun écran pour l'interrupteur : étape 3.

## Totaux du journal
Les écritures `REFERRAL` sont des sommes dues aux apporteurs, pas des encaissements : exclues des entrées, sorties et net, présentées à part (`referral[]` dans `/totals`, ligne « Commissions d'apporteurs (hors totaux) » dans l'écran).

## Limites
- Commissions validées avant ce lot ou interrupteur coupé : non écrites ; reprise unique par script contrôlé = étape 4.
- Si le montant d'une commission ne correspond plus à ce qui a été versé (cas non prévu par le code), la décision est refusée (409) au lieu d'une correction silencieuse. Dans le remboursement d'une commande, ce refus annulerait le remboursement : à surveiller.
- Production : la migration 108 s'applique au démarrage du serveur ; sauvegarde ou branche Neon avant le déploiement manuel.
