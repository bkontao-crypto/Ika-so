# Journal financier : lecture (Phase 5, lot 2)

État au 2026-11-29. Le journal (`ika_financial_entries`, migration 106) est en ajout seul. Ce lot le rend consultable, sans rien écrire et sans migration.

## Accès
- Permission `economie.revenus`, revérifiée par le service à chaque appel. Superadmin ; délégable.
- Menu Owner Center : « Gestion économique » > « Journal financier », visible du Superadmin seulement (comme Commandes et Catalogue). Un admin délégué n'a pas l'entrée de menu mais l'API l'accepte. Rendre l'entrée visible aux délégués demanderait un module délégable : décision du propriétaire.

## Routes (lecture seule, montées dans `server/app.js`)
- `GET /api/staff/economy/journal` : page d'écritures, de la plus récente à la plus ancienne ; pagination par curseur sur `(occurred_at, id)`, 50 par page, 100 au plus.
- `GET /api/staff/economy/journal/totals` : totaux sous les mêmes filtres.
- Filtres : `type`, `currency`, `origin`, `from`, `to` (date de l'événement, UTC), `paymentId`, `orderId`.
- Aucune route d'écriture, de correction, de suppression ni d'export.

## Règles de lecture
- Montants : entiers dans la plus petite unité de la devise ; refus net d'une valeur hors des entiers sûrs de JavaScript.
- Totaux : un groupe par devise ET par nature (essai ou hors essai) ; jamais de somme entre groupes (§24).
- Fournisseur `fake` : signalé « Essai » à l'écran.
- Écriture `BACKFILL` : affichée avec sa date d'événement, jamais celle de la reprise.
- `provider_ref` vide d'un remboursement : affiché « non renseignée » ; la référence reste dans `ika_payments.refund_ref`.

## Fichiers
`server/services/financial-journal.js`, `server/routes/economy-journal.js`, `public/js/owner/v-journal.js`, `public/js/owner/journal-format.js`, `public/js/owner/main.js` ; tests `test/journal-lecture-pg.test.js`, `test/journal-ecran.test.js`, `test/api-links.test.js`.

## Limites connues
- Aucun index sur `entry_type`, `currency` ni `beneficiary` : acceptable tant que le journal est petit ; sinon index dans un lot à part (migration, niveau C).
- Recette navigateur faite le 2026-11-29 en local (clair, sombre, mobile, état vide, pagination, filtres) ; le débordement en largeur constaté a été corrigé (TASK-010 : bloc du tableau en `min-width: 0`). Migration 106 en production : non vérifiée.
- Retour arrière : annuler la fusion des PR n°53 et n°54 ne touche aucune donnée (aucune migration dans ce lot).

## Répartition des revenus (TASK-011 étape 3)
- Quand l'interrupteur Superadmin `revenue_split` est ouvert ET qu'au moins une règle est active (`ika_split_rules`), chaque encaissement confirmé d'une commande est réparti : parts des bénéficiaires en `PARTNER_COMMISSION`, solde de la plateforme en `PLATFORM_REVENUE`, origine « SPLIT » (libellé « Répartition »). Copie figée dans `ika_split_allocations`.
- Ces parts ventilent un encaissement déjà compté : les totaux les excluent des entrées, sorties et net et les présentent à part (`split`).
- Remboursement : reprise au prorata, écritures négatives liées par `reverses_id` aux parts d'origine.
- Par défaut : interrupteur coupé, aucune règle, donc aucune écriture « SPLIT ».
- Écran Owner Center « Règles de répartition » (TASK-011 étape 4) : ouvrir ou couper l'interrupteur, créer une version (inactive), la simuler, l'activer ou la désactiver. Routes sous `/api/staff/economy/split`, permission « economie.commissions », actions inscrites au journal d'audit. L'écran du journal affiche la ventilation sous chaque groupe de totaux, hors des entrées, sorties et net.
