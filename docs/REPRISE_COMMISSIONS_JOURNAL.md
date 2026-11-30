# Reprise de l'historique des commissions d'apporteurs au journal (TASK-012 étape 4)

Statut : RÉALISÉ, NON VÉRIFIÉ (code écrit depuis le chat, aucun `npm test` ni aucune exécution par l'agent). Jamais exécuté sur une base réelle. Aucune migration.

## Pourquoi
Depuis l'étape 2, une commission est écrite au journal à sa validation, mais seulement si l'interrupteur `referral_journal` est ouvert. Les commissions **validées avant la migration 108**, ou pendant que l'interrupteur était coupé, n'ont donc aucune écriture : le portefeuille ne les compte pas dans le « Solde disponible à réclamer ». Cette reprise les y met, une seule fois.

## Ce que fait le script
`scripts/reprise-commissions-journal.mjs` (logique dans `server/lib/referral-backfill.js`) :
- **Cible** : toute commission `VALIDATED` qui n'a **aucune** écriture au journal. Les statuts `PENDING`, `BLOCKED` et `CANCELLED` n'ont jamais d'écriture (solde nul).
- **Action** : pour chacune, appelle `referralJournal.sync` (le même code que la validation) dans sa propre transaction : une écriture `PARTNER_COMMISSION` positive, origine `REFERRAL`, bénéficiaire = identifiant du partenaire, rang 1, auteur `system`, justification « Reprise de l'historique (TASK-012 étape 4) ».
- **Datation** : l'écriture porte la date de la reprise, pas celle de la validation (le journal est en ajout seul, sans date rétroactive).
- **Rejouable** : rang unique en base (migration 108) + verrou de ligne de la commission ; une commission déjà reprise est ignorée ; deux exécutions simultanées n'écrivent jamais deux fois.
- **Un lot par exécution** (`--limit`, 200 par défaut, 1000 au plus) ; une commission en échec n'empêche pas les autres et reste à reprendre.
- **Trace** : une ligne `REFERRAL_JOURNAL_BACKFILL` (acteur `cli`) dans `ika_audit` à chaque écriture réelle.

## Mode d'emploi (manuel, jamais automatique)
1. Sauvegarde ou branche Neon de la base visée. Migrations 106 à 108 appliquées.
2. **Simulation** (ne modifie rien) : `DATABASE_URL=… node scripts/reprise-commissions-journal.mjs` : liste, totaux par devise (jamais additionnés), état de l'interrupteur.
3. Ouvrir l'interrupteur `referral_journal` (Owner Center > Portefeuilles). **Le script refuse d'écrire s'il est coupé.**
4. **Écriture** : `DATABASE_URL=… node scripts/reprise-commissions-journal.mjs --apply --confirm=REPRENDRE`. Relancer tant qu'il en reste.
5. Contrôle : la simulation doit afficher 0 commission ; le portefeuille de chaque apporteur doit montrer le disponible attendu.

## Retour arrière
Le journal est en ajout seul : on ne supprime pas une écriture. Une reprise erronée se corrige par une écriture négative liée (comme un blocage de commission) ou, sur une copie de test, en restaurant la sauvegarde. D'où la sauvegarde obligatoire et la simulation d'abord.

## Limites
- Aucune exécution n'a eu lieu : à lancer d'abord sur une copie ou une branche Neon, puis en production **avec l'accord du propriétaire**.
- Commission dont le montant est nul ou incohérent : la contrainte de la base refuse l'écriture ; la commission est signalée en échec, sans bloquer les autres.
- Seules les commissions de la table `ika_referral_commissions` sont reprises ; les parts de répartition (origine `SPLIT`) n'ont pas besoin de reprise.
- Test : `test/referral-backfill-pg.test.js`.
