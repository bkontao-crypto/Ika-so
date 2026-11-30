# Portefeuilles de suivi — lecture des soldes (TASK-012 étape 1)

Statut : RÉALISÉ, NON VÉRIFIÉ (code écrit depuis le chat, aucun `npm test` exécuté). Lecture seule, sans migration, niveau A.

## Ce que c'est
Un portefeuille est un **suivi** de ce qui est dû à un apporteur. Ce n'est ni un compte bancaire ni de la monnaie électronique : libellé « Solde disponible à réclamer ». Aucun retrait (lot 5).

## Sources (jamais mélangées)
- **Journal** (`ika_financial_entries`) : `journal[]`, une ligne par devise ET par nature (essai `fake` ou réel). Pour le bénéficiaire = identifiant du partenaire : `commissions` (écritures `PARTNER_COMMISSION`), `payouts` (écritures `PAYOUT`, négatives, aucune écrite à ce jour), `available` = commissions + payouts, `paid` = opposé des payouts.
- **Commissions d'apporteurs** (`ika_referral_commissions`) : `referral[]`, une ligne par devise avec `pending`, `validated`, `blocked`, `cancelled`. Depuis l'étape 2 (migration 108), une commission **validée** est écrite au journal (`PARTNER_COMMISSION`, origine `REFERRAL`) si l'interrupteur `referral_journal` est ouvert, et entre alors dans le « disponible ». Les commissions validées avant, ou pendant que l'interrupteur était coupé, n'y entrent qu'avec la reprise de l'étape 4.
- Aucune somme entre devises, ni entre essai et réel.

## Routes (lecture seule, montées dans `server/app.js`)
- `GET /api/me/wallet` : portefeuille de l'apporteur connecté (404 sans inscription d'apporteur). Historique : 50 dernières écritures, vue réduite (ni payeur, ni auteur, ni paiement, ni commande).
- `GET /api/staff/economy/wallets` : tous les portefeuilles (200 au plus), soldes seulement.
- `GET /api/staff/economy/wallets/:partnerId` : un portefeuille avec historique.
- Permission « economie.commissions » pour les deux routes du personnel, revérifiée par le service. Aucune route d'écriture.

## Limites connues
- Les parts de répartition d'un bénéficiaire dont le texte libre n'est pas un identifiant de partenaire restent visibles dans le journal mais n'ont pas de portefeuille.
- Pas de pagination de l'historique (50 dernières, `historyTruncated`), pas d'index sur `beneficiary` (index = migration, niveau C, seulement si la lenteur apparaît).
- Pas d'écran : étape 3. Écriture des commissions validées au journal : étape 2, voir `docs/COMMISSIONS_APPORTEURS_JOURNAL.md`.
