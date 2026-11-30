# Fiche tâche

- ID : TASK-012 (numéro proposé, à confirmer)
- Titre : TASK-002 lot 4 : portefeuilles de suivi des commissions (cahier d'ordonnance §20, sans les retraits)
- Statut : `À PROPOSER` (aucune autorisation d'exécution, aucun code ; seule la fiche est sur une branche de documentation)
- Agent actif : aucun
- Date de préparation : 2026-11-30, sur la branche principale au commit `5b31902` (fusion de la PR n°66)
- Branche : `docs/task-012-fiche-portefeuilles` (fiche seule)
- PR : PR de documentation de cette fiche (numéro dans l'historique Git)
- Autorisation explicite (référence/date) : documentation seule, « Ouvre le PR de documentation et fusionne » (2026-11-30, voir `APPROVALS.md`). Aucune pour l'exécution : une tâche du backlog n'est pas autorisée tant que le propriétaire ne l'a pas dit.
- Périmètre autorisé : néant

## Objectif
Donner à chaque bénéficiaire (apporteur d'affaires, partenaire, agence, tiers) un **portefeuille de suivi** : ce qui lui est dû, ce qui est en attente, validé, bloqué, déjà payé, avec l'historique. Le solde **provient du journal financier** ; personne, administrateur compris, ne peut modifier un solde directement. Le portefeuille n'est **ni un compte bancaire ni de la monnaie électronique** : le libellé de l'écran est « Solde disponible à réclamer ».

## Exigences du cahier (§20, rappel)
Afficher : solde disponible à réclamer ; commissions en attente ; validées ; bloquées ; paiements effectués ; historique. Solde issu du journal. Aucune modification directe d'un solde par un administrateur. Les retraits (§20.1 : demande, contrôle du solde, validation, exécution, preuve, seuils) restent **désactivés par défaut** et font l'objet du lot 5.

## Contexte vérifié (2026-11-30, lecture du dépôt)
- Journal `ika_financial_entries` (migration 106) : ajout seul (déclencheurs), montants entiers signés, une devise par écriture, champ `beneficiary` (`IKA` ou identifiant), `reverses_id`, `origin` en texte libre (sans contrainte). Le statut d'une écriture est toujours `VALIDATED` : **le journal ne connaît pas « en attente » ni « bloqué »**.
- Répartition (TASK-011, fusionnée) : les parts des bénéficiaires sont écrites en `PARTNER_COMMISSION` (origine `SPLIT`), positives à l'encaissement, négatives au remboursement (reprise au prorata, liée par `reverses_id`). Le bénéficiaire d'une règle est un texte libre (80 caractères) : « identifiant du partenaire, de l'agence ou du tiers ». Ces parts ventilent un encaissement déjà compté et sont exclues des totaux « entrées / sorties / net ».
- Commissions des apporteurs (migrations 104 et 105) : table `ika_referral_commissions`, statuts `PENDING`, `VALIDATED`, `BLOCKED`, `CANCELLED`, validation manuelle par l'équipe (permission `economie.commissions`). **Elles ne passent pas par le journal** : décision du propriétaire du 2026-11-29 (« circuit propre, journal au lot 4 »).
- Côté apporteur, le tableau de bord expose déjà les sommes `pending`, `validated`, `blocked` et un champ `paymentsReceived` laissé vide avec le commentaire « Phase 5 : portefeuille et retraits » (`server/services/referral.js`).
- Aucun code ni écran de portefeuille n'existe. Dernière migration sur la branche principale : 107 ; prochaine libre : 108, à revérifier dans `migrations/` et dans les PR ouvertes avant de la nommer.
- Production : Auto-Deploy de Render désactivé (déclaré le 2026-11-30). Les migrations 106 et 107 et le moteur de répartition ne sont pas vérifiés en ligne. Un portefeuille n'a de sens en production qu'après ce déploiement manuel, précédé d'une sauvegarde ou d'une branche Neon.

## Points qui demandent une décision (voir « Questions »)
1. **Écart entre le journal et les états du cahier.** « En attente » et « bloquées » n'existent que dans `ika_referral_commissions`. Le journal ne peut donner que le **disponible** (écritures validées). Les autres lignes de l'écran viendraient donc des commissions d'apporteurs, avec une mention d'origine claire.
2. **Rattachement d'un bénéficiaire à un compte.** Le champ `beneficiary` des parts de répartition est libre. Sans convention, un portefeuille ne peut pas retrouver ses écritures.
3. **Écriture des commissions d'apporteurs au journal.** Une commission validée doit devenir une écriture `PARTNER_COMMISSION` pour compter dans le solde. Ce passage doit être idempotent (une commission, une écriture). Le journal n'a pas de colonne dédiée à la commission d'origine : un garde-fou d'unicité fiable demanderait probablement la migration 108 (niveau C). Alternative sans migration : garde applicatif seulement, plus fragile.
4. **Historique déjà validé.** Des commissions validées avant ce lot n'ont aucune écriture. Les reprendre est une opération de données ponctuelle à encadrer ; ne pas les reprendre laisse des soldes à zéro pour le passé.

## Questions
1. **Découpage** : (a) lecture seule d'abord, sans migration, puis écriture au journal ; (b) tout en un lot. Proposition : (a), du moins risqué au plus risqué, comme pour les lots 2 et 3.
2. **Qui voit quoi** : proposition : l'apporteur voit son portefeuille ; l'équipe voit tous les portefeuilles via la permission existante `economie.commissions` (pas de nouvelle permission) ; Superadmin seul pour l'entrée de menu, comme le journal. À confirmer.
3. **Identifiant du bénéficiaire** : proposition : l'identifiant du partenaire (apporteur) ; les parts de répartition d'un bénéficiaire inconnu restent visibles dans le journal mais n'ont pas de portefeuille tant qu'il n'est pas rattaché.
4. **Commissions d'apporteurs au journal** : proposition : écrire l'écriture à la **validation** par l'équipe (pas avant), avec la migration 108 pour l'unicité si le propriétaire l'accepte ; sinon garde applicatif. À trancher.
5. **Historique** : reprendre ou non les commissions déjà validées, une seule fois, par script contrôlé et rejouable ?
6. **Remboursement d'une commande** : une commission déjà versée au solde puis bloquée ou annulée doit-elle produire une écriture négative liée, comme pour la répartition ? Proposition : oui, jamais de modification d'une écriture existante.

## Décisions du propriétaire (formulaire du 2026-11-30)
1) Découpage : lecture seule d'abord, sans migration (question 1). 2) Commissions d'apporteurs écrites au journal à la validation, avec la migration 108 pour l'unicité (question 4) : niveau C pour l'étape 2. 3) Commissions déjà validées avant le lot : les reprendre une seule fois, par script contrôlé (question 5). 4) Questions 2, 3 et 6 : « oui aux propositions » : l'apporteur voit son portefeuille, l'équipe voit tous les portefeuilles avec la permission `economie.commissions` (entrée de menu réservée au Superadmin) ; identifiant du bénéficiaire = identifiant du partenaire ; remboursement après versement au solde = écriture négative liée, aucune écriture existante modifiée. Les six questions sont tranchées.

## Découpage proposé (une PR par étape ; chaque étape attend son autorisation)
1. **Lecture des soldes, sans migration (niveau A)** : service de calcul du portefeuille d'un bénéficiaire à partir du journal (disponible, historique) et des commissions d'apporteurs (en attente, validées, bloquées), par devise, sans jamais additionner deux devises ; route de lecture ; tests PostgreSQL.
2. **Écriture des commissions d'apporteurs au journal (migration 108 éventuelle, niveau C)** : validation → écriture `PARTNER_COMMISSION` ; blocage ou annulation → écriture négative liée ; unicité ; script de retour arrière `scripts/rollback/108_*_down.sql` placé avant 107 ; interrupteur dédié, coupé par défaut.
3. **Écrans** : portefeuille de l'apporteur (remplace `paymentsReceived: []`) et rubrique « Portefeuilles » de l'Owner Center ; libellés sans mot bancaire ; recette navigateur (clair, sombre, mobile, état vide).
4. **Reprise de l'historique** (si décidée à la question 5), après sauvegarde.

## Critères d'acceptation (proposés)
- [ ] Le solde disponible d'un bénéficiaire égale la somme de ses écritures du journal, par devise ; aucune route ni écran ne permet de le modifier.
- [ ] Les lignes en attente et bloquées sont étiquetées avec leur source (commissions d'apporteurs).
- [ ] Aucune somme entre devises ; paiements d'essai (`fake`) jamais présentés comme réels.
- [ ] Une commission validée ne produit qu'une écriture, même en cas de double clic ou de rejeu.
- [ ] Blocage ou annulation après validation : écriture négative liée, aucune écriture existante modifiée.
- [ ] Interrupteur coupé par défaut : sans action du Superadmin, aucune écriture nouvelle.
- [ ] `npm test` vert ; si migration : appliquée, retour arrière, réappliquée sur PostgreSQL 16 local ; recette navigateur de l'écran.

## Hors périmètre
Retraits et versements (lot 5, §20.1) ; transactions immobilières (lot 6) ; tout paiement réel ; écriture de type `PAYOUT` ; `ci.yml` ; production, Neon, Render.

## Risques et précautions
- La migration 108, si elle existe, s'applique au démarrage du serveur : sauvegarde ou branche Neon avant déploiement ; niveau C (clic du propriétaire).
- Le journal est en ajout seul : une erreur d'écriture ne se corrige que par une écriture liée. D'où l'interrupteur coupé par défaut et les tests d'idempotence.
- Aucun index sur `entry_type`, `currency` ni `beneficiary` : le calcul d'un solde peut ralentir si le journal grossit ; index = migration, niveau C, seulement si la lenteur apparaît.
- Un solde affiché ne vaut pas versement : aucune promesse de paiement tant que le lot 5 n'existe pas et que les obligations réglementaires locales ne sont pas vérifiées.

## Étapes
- [x] Décisions du propriétaire (questions 1 à 6, 2026-11-30)
- [x] Étape 1 (lecture des soldes) : PR n°68, fusionnée le 2026-11-30
- [x] Étape 2 (commissions au journal, migration 108) : autorisée le 2026-11-30, réalisée sur `feature/task-012-etape2-journal`, PR n°71, fusion par le propriétaire (niveau C)
- [ ] Étapes 3 (écrans) et 4 (reprise de l'historique), chacune après son autorisation

## Résultats de tests
| Commande | Résultat | Date | Notes |
|---|---|---|---|
| Aucune | Non exécuté | 2026-11-30 | Fiche seule, aucun code |
| `npm test` (étape 1, `main` `7bebd12`) | 751/751 | 2026-11-30 | PostgreSQL 16, bac à sable |
| `npm test` (étape 2) | 752/752 | 2026-11-30 | PostgreSQL 16, bac à sable ; `test/referral-journal-pg.test.js` 1/1 |
| Migration 108 : application, retour arrière, réapplication, relance | Réussi | 2026-11-30 | écriture conservée au retour arrière, colonnes retirées |

## Terminé et vérifié
Rien. Lecture du dépôt faite le 2026-11-30 : `AGENTS.md`, `00_START_HERE.md`, `LIVE.md`, `CURRENT_TASK.md`, `ETAT_REPRISE_AGENT.md`, fiche TASK-011, backlog, cahier d'ordonnance §19 à §21, migrations 104 à 107 (extraits), `revenue-split.js`, `referral.js`. Aucune PR ouverte et aucun commit récent hors la PR n°66 : pas d'agent actif.

## Reste à faire
Tout, après autorisation.

## Prochaine action exacte
Attendre l'autorisation explicite du propriétaire pour l'étape 1 (niveau A, lecture seule, sans migration), par exemple « CONTINUER TASK-012 étape 1 ». Aucun code avant.
