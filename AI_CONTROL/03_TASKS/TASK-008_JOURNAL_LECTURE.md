# Fiche tâche

- ID : TASK-008
- Titre : TASK-002 lot 2 : lecture du journal financier et écran Owner Center (sans migration)
- Statut : `VÉRIFIÉE` (recette navigateur du 2026-11-29 ; débordement corrigé par TASK-010)
- Agent actif : aucun
- Date de début : 2026-11-29
- Branches : `feature/task-008-journal-lecture` (verrou, PR n°52), `feature/task-008-journal-lecture-code` (serveur, PR n°53), `feature/task-008-journal-ecran` (écran, PR n°54), `docs/task-008-cloture` (documentation)
- PR : n°52, n°53, n°54 fusionnées le 2026-11-29 (20h35, 20h49 et 20h58 UTC) par le propriétaire
- Autorisation explicite : « CORRIGER TASK-008 » puis « CONTINUER TASK-008 » (2026-11-29), niveau A. Voir `AI_CONTROL/09_DECISIONS/APPROVALS.md`. Expirée à la fusion de la PR de clôture.
- Périmètre autorisé : celui ci-dessous.

## Objectif
Rendre le journal financier (migration 106, lot 1) consultable par l'équipe habilitée, en lecture seule, avec des totaux par devise. Ce lot ne fait bouger aucun argent : il permet de vérifier les écritures du lot 1 sur de vrais paiements avant d'ajouter la répartition, le portefeuille et les retraits (cahier d'ordonnance §20 : le solde doit provenir du journal).

## Contexte vérifié (2026-11-29)
- PR n°49 fusionnée le 2026-11-29 à 20h04 UTC : table `ika_financial_entries` en ajout seul, déclencheur sur `ika_payments` (écritures `COLLECTION` à l'encaissement, `REFUND` au remboursement), reprise de l'historique. Application de la migration 106 en production : non vérifiée.
- Permission `economie.revenus` : déjà créée (migration 098), accordée au SUPERADMIN et délégable. Aucune nouvelle permission.
- Cahier d'ordonnance : §19, §20, §22, §24, §26.
- Limite connue du lot 1 : `provider_ref` d'une écriture `REFUND` peut être vide si l'équipe saisit le remboursement avant la confirmation du fournisseur ; l'écran affiche « non renseignée ».

## Périmètre réalisé
1. Service `server/services/financial-journal.js` : liste paginée et totaux, permission contrôlée à chaque appel (PR n°53).
2. Routes en lecture seule `server/routes/economy-journal.js`, montées sous `/api/staff/economy/journal` dans `server/app.js` ; `test/api-links.test.js` étendu (PR n°53).
3. Filtres : type, devise, origine, période, paiement, commande ; curseur sur `(occurred_at, id)`, taille plafonnée à 100.
4. Totaux par devise, par nature (essai ou hors essai) et par type ; jamais de somme entre devises.
5. Écran « Journal financier » (`public/js/owner/v-journal.js`, formats dans `journal-format.js`, menu et vues dans `main.js`) : mention « Essai », état vide honnête, aucun style en ligne (PR n°54).
6. Documentation : `docs/JOURNAL_FINANCIER.md`.

## Hors périmètre (inchangé)
Écriture ou ajustement manuel du journal, export, répartition (§21), commissions et portefeuille, retraits, transactions immobilières, toute migration (index compris), `ci.yml`, production, Neon, Render.

## Critères d'acceptation
- [x] Sans connexion : 401 ; membre sans `economie.revenus` : 403 ; avec la permission déléguée : 200. Couvert par `test/journal-lecture-pg.test.js` et le test de garde des routes `/staff/*` ; contrôle `test` de la PR n°53 réussi selon le propriétaire.
- [x] Aucune route ni écran ne permet de modifier ou supprimer une écriture (`test/journal-ecran.test.js` lit le source de l'écran ; routes en GET seulement).
- [x] Totaux séparés par devise (test PostgreSQL du lot, PR n°53).
- [x] Filtres et pagination sur PostgreSQL (test du lot, PR n°53).
- [x] Écritures `fake` signalées « Essai » (contrôle de source).
- [x] Écran correct en clair et en sombre, sur ordinateur et sur mobile : vérifié le 2026-11-29 après le correctif de TASK-010 (débordement en largeur).
- [x] Aucun script ni style en ligne (contrôle de source). `npm test` complet : contrôle `test` de la PR n°54 réussi, déclaré par le propriétaire, non relu par l'agent. `stamp-sw` : non nécessaire (`public/js/owner/` n'est pas dans `SHELL` de `sw.js`).

## Résultats de tests
| Commande | Résultat | Date | Notes |
|---|---|---|---|
| Contrôle `test` de la PR n°54 (GitHub Actions) | réussi, déclaré par le propriétaire | 2026-11-29 | non relu par l'agent ; nombre de tests non consigné |
| Contrôle `test` de la PR n°53 | non relu | 2026-11-29 | PR fusionnée par le propriétaire |
| `npm test` local, recette navigateur | réussis (730/730 ; recette navigateur du 2026-11-29 (Claude Code, base jetable PostgreSQL 16, paiements d'essai) : clair, sombre, ordinateur, mobile iPhone 13, état vide, pagination 50 puis 65 sans doublon, filtre devise, réinitialisation, 0 erreur console ; débordement en largeur trouvé et corrigé par TASK-010) | 2026-11-29 | Claude Code |

## Terminé et vérifié
Tout le lot, avec le correctif de TASK-010. Production non vérifiée.

## Reste à faire
- Recette navigateur de l'écran : faite le 2026-11-29 (voir ci-dessus).
- Décision du propriétaire : entrée de menu visible aux admins délégués ou non.
- Vérifier l'écran sur de vraies écritures après application de la migration 106 en production.
- `ARCHITECTURE_MONETISATION.md` : ajouter une mention du journal en lecture (non fait ; la page `docs/JOURNAL_FINANCIER.md` fait foi en attendant).

## Lots suivants de la Phase 5 (à proposer séparément, dans cet ordre)
- Lot 3 : moteur de répartition (§21), règles figées à la transaction, arrondis déterministes. Migration, niveau C.
- Lot 4 : commissions partenaires vers le journal (`PARTNER_COMMISSION`, somme due à un tiers) et portefeuille en lecture seule.
- Lot 5 : retraits, désactivés par défaut.
- Lot 6 : commissions sur locations et ventes (§7 et §8), après décisions métier du propriétaire.

## Prochaine action exacte
Aucune sans autorisation. Pour le lot 3 : fiche `À PROPOSER`, puis attendre « CONTINUER » du propriétaire.
