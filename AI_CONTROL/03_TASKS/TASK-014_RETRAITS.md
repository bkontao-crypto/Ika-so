# Fiche tâche

- ID : TASK-014 (numéro proposé dans le backlog)
- Titre : TASK-002 lot 5 : retraits des bénéficiaires (cahier d'ordonnance §20.1)
- Statut : `À PROPOSER` (aucune autorisation d'exécution, aucun code ; seule la fiche est sur une branche de documentation)
- Agent actif : aucun
- Date de préparation : 2026-12-01 (UTC), sur la branche principale au commit `cf8f1a0` (fusion de la PR n°76)
- Branche : `docs/task-014-fiche-retraits` (fiche seule)
- PR : PR de documentation de cette fiche (numéro dans l'historique Git)
- Autorisation explicite (référence/date) : documentation seule, réponse au formulaire « Écrire la fiche TASK-014 (PR de documentation, niveau A, sans code) » (2026-12-01, voir `APPROVALS.md`). Aucune pour l'exécution : une tâche du backlog n'est pas autorisée tant que le propriétaire ne l'a pas dit.
- Périmètre autorisé : néant

## Objectif
Permettre à un bénéficiaire (apporteur d'affaires, puis éventuellement partenaire ou agence) de **demander le versement** de son « solde disponible à réclamer », avec contrôle du solde, validation par l'équipe, exécution du paiement, référence et preuve, et historique complet. Un retrait est un **suivi de paiement d'une somme due**, pas un service bancaire : le portefeuille n'est ni un compte bancaire ni de la monnaie électronique.

## Exigences du cahier (rappel)
- §20.1 : demande de retrait ; montant ; moyen de paiement ; bénéficiaire ; contrôle du solde ; vérification du compte ; validation ; exécution ; référence de paiement ; preuve ; historique. Retraits **désactivés par défaut**. Seuils minimum et maximum **configurables**. Les paiements de commissions respectent les obligations réglementaires locales.
- §3.4 : retraits INACTIFS à l'installation et après toute migration ; aucun retrait ne s'active seul.
- §18 : réutiliser les intégrations existantes ; ne pas déclarer un opérateur intégré tant que les vraies opérations n'ont pas été testées ; confirmation côté serveur, idempotence, références uniques, journalisation, réconciliation.
- §19 et §20 : journal en ajout seul ; correction par une écriture liée ; le solde provient du journal ; aucune modification directe d'un solde par un administrateur.
- §26 : permission distincte pour valider les retraits ; opérations financières sensibles avec confirmation supplémentaire et journalisation.

## Contexte vérifié (2026-12-01, lecture du dépôt ; le code n'a pas été relu pour cette fiche)
- Le journal `ika_financial_entries` (migration 106) est en ajout seul ; le portefeuille (TASK-012, `docs/PORTEFEUILLES.md`) lit déjà des écritures `PAYOUT` négatives : `payouts`, `paid` = opposé des payouts, `available` = commissions + payouts. **Aucune écriture `PAYOUT` n'est écrite à ce jour.** Que le type `PAYOUT` soit accepté par les contraintes de la migration 106 est à vérifier dans `migrations/` avant de nommer quoi que ce soit.
- Le portefeuille donne le « disponible » par devise et par nature (essai `fake` ou réel), sans jamais mélanger devises ni essai et réel.
- Les commissions d'apporteurs validées avant la migration 108, ou pendant que l'interrupteur `referral_journal` était coupé, n'entrent pas dans le « disponible » tant que la reprise de TASK-012 étape 4 n'a pas été exécutée. Cette exécution n'est pas confirmée : **tant qu'elle n'est pas faite, les soldes sont incomplets** et un retrait calculé dessus le serait aussi.
- Dernière migration sur la branche principale : 108 ; prochaine libre : 109, à revérifier dans `migrations/` et dans les PR ouvertes avant de la nommer. Migrations 106 à 108 : non déployées en production (Auto-Deploy de Render désactivé, déclaré le 2026-11-30).
- Fournisseurs de paiement réels (CinetPay, PayDunya) : jamais testés avec de vraies opérations ; seuls des paiements d'essai sont consignés. Aucun opérateur ne peut donc être déclaré disponible pour verser (§18, §34).
- Le journal ne connaît que le statut `VALIDATED` : il n'a pas d'état « en attente ». Une demande de retrait ouverte ne peut donc pas être représentée dans le journal sans une structure propre.
- Permissions existantes : `economie.revenus` (journal), `economie.commissions` (portefeuilles et commissions). Le nom de la permission des retraits n'est pas fixé (point ouvert de la fiche de reprise : noms des permissions avec le système `economie.*`).

## Décisions du propriétaire (formulaires du 2026-12-01)
1) **Découpage** : étape 1 = demande et contrôle du solde ; étape 2 = validation et exécution. 2) **Mode de paiement** : « les 2 avec interrupteur » : un mode manuel contrôlé (l'équipe paie hors plateforme, puis saisit la référence et la preuve) et un mode via l'API du fournisseur, chacun derrière son propre interrupteur. 3) Écrire cette fiche en PR de documentation, niveau A, sans code.

Interprétation retenue (à corriger par le propriétaire si elle est fausse) : les deux modes existent, tous deux coupés par défaut, en plus de l'interrupteur général des retraits. Le mode via l'API reste inutilisable tant que les vraies opérations du fournisseur n'ont pas été testées (§18).

## Conception proposée (NON décidée, à confirmer)
- **Demandes** : une table propre aux demandes de retrait (nom provisoire `ika_payout_requests`, migration 109 probable, niveau C), avec statuts proposés `REQUESTED`, `APPROVED`, `REJECTED`, `CANCELLED`, `PAID`, `FAILED`, devise sur chaque demande, bénéficiaire = identifiant du partenaire (convention de TASK-012), montant en plus petite unité de la devise, historique des changements d'état.
- **Contrôle du solde** : disponible du journal (par devise, essai et réel séparés) moins les demandes ouvertes (`REQUESTED`, `APPROVED`) ; calcul et création dans une même transaction avec verrou, pour que deux demandes simultanées ne dépassent pas le solde.
- **Journal** : l'écriture `PAYOUT` négative n'est écrite qu'à l'**exécution confirmée**, liée à la demande, une demande pour une écriture au plus (unicité). Un échec constaté après écriture, ou une annulation, se corrige par une écriture de régularisation liée ; aucune écriture existante n'est modifiée (§19).
- **Interrupteurs** (noms provisoires) : général des retraits, `payout_manual`, `payout_provider`, tous coupés par défaut ; aucun ne s'ouvre seul après migration, redémarrage ou mise à jour (§3.4).
- **Seuils** : minimum et maximum par devise, réglables par le Superadmin, jamais inscrits dans le code ni dans le navigateur.
- **Permission** : une permission distincte pour valider et exécuter les retraits ; l'apporteur crée et annule seulement ses propres demandes ; confirmation supplémentaire pour valider, rejeter ou exécuter.
- **Mode via l'API** : webhooks signés, idempotence, référence unique, réconciliation (§18.1) ; ouverture conditionnée à des tests réels documentés.

## Découpage proposé (une PR par étape ; chaque étape attend son autorisation)
1. **Demande et contrôle du solde (niveau C probable : migration 109)** : table des demandes, retour arrière `scripts/rollback/109_*_down.sql` (placé avant 108 dans l'ordre des retours arrière), service de création, d'annulation et de lecture, seuils, interrupteurs coupés par défaut, routes (apporteur : créer, lister, annuler ; équipe : lister), tests PostgreSQL (solde insuffisant, seuils, doublons, concurrence, devises, interrupteur coupé). **Aucun versement et aucune écriture au journal.**
2. **Validation et exécution manuelle** : validation ou rejet par l'équipe (permission dédiée, confirmation supplémentaire, journal d'audit), exécution manuelle avec saisie de la référence et de la preuve, écriture `PAYOUT` négative liée, régularisation en cas d'annulation ou d'échec ; derrière `payout_manual`. Niveau C si une migration est nécessaire, sinon A.
3. **Écrans** (proposé, à confirmer) : demande et historique côté apporteur ; rubrique « Retraits » de l'Owner Center (§22, rubrique 18) ; recette navigateur (clair, sombre, mobile, état vide).
4. **Exécution via l'API du fournisseur** (proposé, à confirmer ; le propriétaire a demandé les deux modes, la fiche les sépare par prudence) : derrière `payout_provider`, **seulement après des tests réels** du fournisseur retenu.

## Questions
1. **Seuils** : valeurs minimum et maximum par devise au lancement ? (La fiche n'en invente pas ; le Superadmin les règle.)
2. **Moyens de paiement autorisés** pour un retrait (Orange Money, Wave, Moov Money, virement, autre) et comment le bénéficiaire les enregistre et les fait vérifier (« vérification du compte », §20.1) ?
3. **Double validation** : une seconde validation au-delà d'un montant à fixer ? (§26 demande une confirmation supplémentaire, pas nécessairement deux personnes.)
4. **Preuve de paiement** : référence de transaction en texte seulement, ou pièce jointe ? (Une pièce jointe demande un stockage de fichiers et une règle de confidentialité.)
5. **Frais du fournisseur** : à la charge de qui, et faut-il une écriture « frais fournisseur » (§19) ?
6. **Qui peut demander un retrait** : les apporteurs seulement au début, ou aussi agences et autres partenaires ? Et nom de la nouvelle permission (par exemple `economie.retraits`, proposition non vérifiée dans le code).
7. **Réglementation locale** (Mali et autres pays) : le propriétaire confirme les obligations applicables avant tout versement réel (§20.1). L'agent ne peut pas les établir.
8. **Prérequis** : exécuter d'abord la reprise des commissions (TASK-012 étape 4), en simulation puis en écriture, avant d'ouvrir les retraits ?
9. **Condition d'ouverture du mode via l'API** : quel critère (tests réels consignés, réglage explicite du Superadmin) ?

## Critères d'acceptation (proposés)
- [ ] Retraits, mode manuel et mode via l'API coupés par défaut ; sans action du Superadmin, aucune demande ni écriture nouvelle (y compris après migration, redémarrage, nouvelle installation).
- [ ] Une demande ne dépasse jamais le disponible du journal moins les demandes ouvertes, par devise ; deux demandes simultanées ne peuvent pas dépasser le solde.
- [ ] Seuils minimum et maximum appliqués côté serveur ; aucun montant ni statut lu du navigateur.
- [ ] Aucune somme entre devises ; paiements d'essai (`fake`) jamais présentés comme des versements réels.
- [ ] Une demande produit au plus une écriture `PAYOUT` ; rejeu ou double clic sans effet ; aucune écriture existante modifiée.
- [ ] Un apporteur ne voit et ne manipule que ses propres demandes ; l'équipe n'agit qu'avec la permission dédiée ; aucun solde modifiable directement.
- [ ] Validation, rejet et exécution journalisés avec leur auteur.
- [ ] `npm test` vert ; si migration : appliquée, retour arrière, réappliquée sur PostgreSQL 16 local ; recette navigateur des écrans (étape 3).
- [ ] Aucun opérateur déclaré disponible pour un versement automatique sans test réel consigné.

## Hors périmètre
Tout code et toute migration avant autorisation ; paiement réel ; transactions immobilières (lot 6) ; commissions sur locations et ventes ; modification de `ci.yml` ; production, Neon, Render ; exécution du script de reprise des commissions.

## Risques et précautions
- La migration 109, si elle existe, s'applique au démarrage du serveur : sauvegarde ou branche Neon avant déploiement ; niveau C (clic du propriétaire) ; déploiement manuel (Auto-Deploy désactivé).
- **Argent réel** : une erreur de montant, de bénéficiaire ou de doublon ne se corrige que par une écriture liée et un nouveau versement. D'où les interrupteurs coupés par défaut, l'idempotence et les tests de concurrence.
- Soldes incomplets tant que la reprise des commissions n'est pas exécutée.
- Aucun index sur `entry_type`, `currency` ni `beneficiary` : le calcul d'un solde peut ralentir si le journal grossit ; index = migration, niveau C, seulement si la lenteur apparaît.
- Obligations réglementaires locales sur les versements de commissions : à confirmer par le propriétaire ; l'agent n'est pas juriste.
- Un solde affiché ne vaut pas promesse de paiement tant que les retraits ne sont pas ouverts.

## Étapes
- [x] Fiche rédigée (2026-12-01), décisions de découpage et de mode de paiement du propriétaire consignées
- [ ] Réponses aux questions 1 à 9
- [ ] Étape 1 (demande et contrôle du solde) : autorisation à donner
- [ ] Étape 2 (validation et exécution manuelle) : autorisation à donner
- [ ] Étapes 3 et 4 : à confirmer puis à autoriser

## Résultats de tests
| Commande | Résultat | Date | Notes |
|---|---|---|---|
| Aucune | Non exécuté | 2026-12-01 | Fiche seule, aucun code |

## Terminé et vérifié
Rien. Lecture du dépôt faite le 2026-12-01 : cahier d'ordonnance §3.4, §18 à §20 et §26 ; fiche TASK-012 ; `docs/PORTEFEUILLES.md` ; `ETAT_REPRISE_AGENT.md` et backlog tels que fusionnés par la PR n°76. Le code et les migrations n'ont pas été relus. Aucune PR ouverte à la création de la branche et aucun agent actif.

## Reste à faire
Tout, après autorisation.

## Prochaine action exacte
Attendre les réponses du propriétaire aux questions et son autorisation explicite pour l'étape 1 (niveau C probable, migration 109), par exemple « CONTINUER TASK-014 étape 1 ». Aucun code avant.
