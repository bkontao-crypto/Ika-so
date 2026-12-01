# Fiche tâche

- ID : TASK-014 (numéro proposé dans le backlog)
- Titre : TASK-002 lot 5 : retraits des bénéficiaires (cahier d'ordonnance §20.1)
- Statut : fiche fusionnée (PR n°77) ; étapes 1 à 4 fusionnées (migrations 109, 110, 111 ; écrans et API fournisseur). PR n°92 fusionnée le 2026-12-01.
- Agent actif : ChatGPT (écriture via API GitHub ; tests locaux et navigateur non exécutés)
- Date de préparation : 2026-12-01 (UTC), sur la branche principale au commit `cf8f1a0` (fusion de la PR n°76) ; réponses consignées le même jour
- Branche d'implémentation fusionnée : `feature/task-014-etape4-paydunya` ; PR n°92 ; commit de fusion `496fa62a5bbc87afcc34cba0605f3f83a59833ee`. Suivi : `docs/RETRAITS.md`.
- PR : n°77 (fiche) ; n°79 (étape 1) ; n°83 et n°85 (étape 2) ; n°90 (étape 3, fusionnée le 2026-12-01) ; n°81 fermée sans fusion comme doublon documentaire
- Autorisation explicite : étapes 1 à 3 selon les accords précédents ; étape 4 autorisée par « oui » le 2026-12-01 après proposition PayDunya, Orange Money Mali automatique, Wave/Moov manuel. Fusion de la PR n°92 effectuée par le propriétaire.
- Périmètre étape 4 livré : adaptateur PayDunya PUSH, Orange Money Mali, mode fournisseur derrière interrupteur, migration additive 111, routes, callback authentifié, suivi de statut et tests simulés. Aucun paiement réel ni activation.

## État d'exécution au 01/12/2026 — actualisé après fusion de la PR n°92

- Étape 1 : PR n°79 fusionnée ; migration 109.
- Étape 2 : PR n°83 fusionnée à 01:48 UTC (migration 110, règles, service et tests) ; PR n°85 fusionnée à 01:58 UTC (routes complémentaires et correctif de sécurité sur `canTransition`).
- Migration 110 : additive ; colonnes d'approbation/exécution et liens vers le journal ; retour arrière avec garde-fous dans `scripts/rollback/110_retraits_validation_execution_down.sql`.
- Interrupteurs : `payouts` et `payout_manual` restent coupés par défaut. Le mode manuel ne peut fonctionner que si les deux sont activés explicitement par le Superadmin.
- CI étape 2 : contrôles des PR n°83 et n°85 réussis ; CI de `main` réussie sur `169530ab` à 03:48 UTC.
- Étape 3 : écrans Owner Center « Retraits » et apporteur « Mes retraits », formats et branchements livrés par PR n°90, fusionnée le 2026-12-01 (commit `7d3523a`). Aucun fichier serveur, aucune migration, aucune dépendance ajoutée.
- CI après fusion étape 3 : workflow GitHub n°1087 sur le SHA `976659d` réussi ; `npm ci`, `npm run stamp-sw:check`, `npm test` 796/796, 0 échec, 0 ignoré.
- Étape 4 : PR n°92 fusionnée le 2026-12-01 à 05:43 UTC (commit `496fa62a5bbc87afcc34cba0605f3f83a59833ee`), migration additive 111, client PayDunya PUSH, routes, callback, statut durable, contrôle anti-doublon et UI. CI finale workflow n°1191 sur le HEAD `bfb20c38062e58f244fcde0acce1e9cadaac7556` : `npm ci`, `stamp-sw:check`, `npm test` 813/813, 0 échec, 0 ignoré. Recette navigateur non exécutée ; aucun paiement réel, déploiement ou changement de production. La documentation publique ne confirme pas de sandbox v2 PUSH ; aucun appel réel effectué.
- PR n°81 : brouillon redondant limité aux trois fichiers de suivi ; fermée sans fusion car l'implémentation a été fusionnée par les PR n°83 et n°85.

## Objectif
Permettre à un bénéficiaire (apporteur d'affaires au début, puis éventuellement partenaire ou agence) de **demander le versement** de son « solde disponible à réclamer », avec contrôle du solde, validation par l'équipe, exécution du paiement, référence et preuve, et historique complet. Un retrait est un **suivi de paiement d'une somme due**, pas un service bancaire : le portefeuille n'est ni un compte bancaire ni de la monnaie électronique.

## Exigences du cahier (rappel)
- §20.1 : demande de retrait ; montant ; moyen de paiement ; bénéficiaire ; contrôle du solde ; vérification du compte ; validation ; exécution ; référence de paiement ; preuve ; historique. Retraits **désactivés par défaut**. Seuils minimum et maximum **configurables**. Les paiements de commissions respectent les obligations réglementaires locales.
- §3.4 : retraits INACTIFS à l'installation et après toute migration ; aucun retrait ne s'active seul.
- §18 : réutiliser les intégrations existantes ; ne pas déclarer un opérateur intégré tant que les vraies opérations n'ont pas été testées ; confirmation côté serveur, idempotence, références uniques, journalisation, réconciliation.
- §19 et §20 : journal en ajout seul ; correction par une écriture liée ; le solde provient du journal ; aucune modification directe d'un solde par un administrateur.
- §26 : permission distincte pour valider les retraits ; opérations financières sensibles avec confirmation supplémentaire et journalisation.

## Contexte initial avant exécution (2026-12-01 ; conservé comme historique de préparation)
- Le journal `ika_financial_entries` (migration 106) est en ajout seul ; le portefeuille (TASK-012, `docs/PORTEFEUILLES.md`) lit déjà des écritures `PAYOUT` négatives : `payouts`, `paid` = opposé des payouts, `available` = commissions + payouts. **Aucune écriture `PAYOUT` n'est écrite à ce jour.** Que le type `PAYOUT` soit accepté par les contraintes de la migration 106, et qu'un type « frais fournisseur » (§19) existe ou demande une extension, sont à vérifier dans `migrations/` avant de nommer quoi que ce soit.
- Le portefeuille donne le « disponible » par devise et par nature (essai `fake` ou réel), sans jamais mélanger devises ni essai et réel.
- Les commissions d'apporteurs validées avant la migration 108, ou pendant que l'interrupteur `referral_journal` était coupé, n'entrent pas dans le « disponible » tant que la reprise de TASK-012 étape 4 n'a pas été exécutée. Cette exécution n'est pas confirmée : **tant qu'elle n'est pas faite, les soldes sont incomplets** et un retrait calculé dessus le serait aussi.
- Dernière migration sur la branche principale : 108 ; prochaine libre : 109, à revérifier dans `migrations/` et dans les PR ouvertes avant de la nommer. Migrations 106 à 108 : non déployées en production (Auto-Deploy de Render désactivé, déclaré le 2026-11-30).
- Fournisseurs de paiement réels (CinetPay, PayDunya) : jamais testés avec de vraies opérations ; seuls des paiements d'essai sont consignés. Aucun opérateur ne peut donc être déclaré disponible pour verser (§18, §34).
- Le journal ne connaît que le statut `VALIDATED` : il n'a pas d'état « en attente ». Une demande de retrait ouverte ne peut donc pas être représentée dans le journal sans une structure propre.
- Permissions existantes : `economie.revenus` (journal), `economie.commissions` (portefeuilles et commissions). Le nom de la permission des retraits n'est pas encore vérifié dans le code (point ouvert de la fiche de reprise : noms des permissions avec le système `economie.*`).

## Décisions du propriétaire (formulaires et messages du 2026-12-01)
1) **Découpage** : étape 1 = demande et contrôle du solde ; étape 2 = validation et exécution. 2) **Mode de paiement** : « les 2 avec interrupteur » : un mode manuel contrôlé (l'équipe paie hors plateforme, puis saisit la référence et la preuve) et un mode via l'API du fournisseur, chacun derrière son propre interrupteur. 3) Écrire cette fiche en PR de documentation, niveau A, sans code.

4) **Réponses aux 9 questions** : « je valide tout », en réponse aux recommandations de l'agent (voir « Questions et réponses »). Les valeurs chiffrées sont des **points de départ proposés par l'agent, sans donnée de volume**, validés par le propriétaire et réglables par le Superadmin.

Interprétation retenue pour le point 2 (à corriger par le propriétaire si elle est fausse) : les deux modes existent, tous deux coupés par défaut, en plus de l'interrupteur général des retraits. Le mode via l'API reste inutilisable tant que les vraies opérations du fournisseur n'ont pas été testées (§18).

## Questions et réponses (2026-12-01)
1. **Seuils** : minimum 5 000 FCFA et maximum 200 000 FCFA par demande, réglables par devise par le Superadmin, jamais inscrits dans le code ni dans le navigateur.
2. **Moyens de paiement** : Orange Money, Wave et Moov Money seulement, sur un numéro enregistré au nom de l'apporteur ; pas de virement bancaire au début. L'équipe vérifie le numéro avant le premier retrait ; tout changement de numéro remet le compte en vérification.
3. **Double validation** : validation simple avec confirmation supplémentaire en dessous d'un seuil, seconde validation par le Superadmin au-dessus (point de départ : 100 000 FCFA, réglable).
4. **Preuve de paiement** : référence de transaction en texte, obligatoire, pour l'étape 2. Pièce jointe plus tard (stockage de fichiers et règle de confidentialité à prévoir à ce moment).
5. **Frais du fournisseur** : absorbés par IKA SÔ au début, avec une écriture « frais fournisseur » séparée au journal. Décision commerciale du propriétaire ; coût à surveiller quand le volume grandit.
6. **Qui peut demander** : les apporteurs seulement au début. Permission des retraits : `economie.retraits` (nom proposé, **à vérifier dans le système de permissions `economie.*` au début de l'étape 1**).
7. **Réglementation locale** : validée comme principe, mais **action du propriétaire en attente** : faire confirmer par un comptable ou un juriste au Mali ce qui s'applique au versement de commissions et à la déclaration de ces revenus. L'agent ne peut pas l'établir. Tant que c'est en attente, les retraits restent coupés.
8. **Prérequis** : exécuter d'abord la reprise des commissions (TASK-012 étape 4) avant d'ouvrir les retraits : simulation sur une branche Neon après sauvegarde, puis écriture une fois l'interrupteur `referral_journal` ouvert. **Exécution non confirmée à ce jour.** Ce prérequis conditionne l'**ouverture** des retraits, pas le développement derrière interrupteur coupé.
9. **Ouverture du mode via l'API** : deux conditions réunies : tests réels consignés avec le fournisseur retenu et réglage explicite du Superadmin. Le mode manuel passe en premier.

## Conception (en partie décidée par les réponses ci-dessus ; le reste reste à confirmer)
- **Demandes** *(proposé)* : une table propre aux demandes de retrait (nom provisoire `ika_payout_requests`, migration 109 probable, niveau C), statuts proposés `REQUESTED`, `APPROVED`, `REJECTED`, `CANCELLED`, `PAID`, `FAILED`, devise sur chaque demande, bénéficiaire = identifiant du partenaire (convention de TASK-012), montant en plus petite unité de la devise, historique des changements d'état.
- **Moyen de paiement** *(décidé en principe, structure proposée)* : opérateur (Orange Money, Wave, Moov Money), numéro et nom du titulaire, avec un statut de vérification ; changement de numéro = retour en vérification.
- **Contrôle du solde** *(proposé)* : disponible du journal (par devise, essai et réel séparés) moins les demandes ouvertes (`REQUESTED`, `APPROVED`) ; calcul et création dans une même transaction avec verrou, pour que deux demandes simultanées ne dépassent pas le solde.
- **Journal** *(proposé)* : l'écriture `PAYOUT` négative n'est écrite qu'à l'**exécution confirmée**, liée à la demande, une demande pour une écriture au plus (unicité). Un échec constaté après écriture, ou une annulation, se corrige par une écriture de régularisation liée ; aucune écriture existante n'est modifiée (§19). Les frais du fournisseur absorbés par IKA SÔ *(décidé)* sont écrits à part ; l'écriture « frais fournisseur » peut demander une extension du journal, à vérifier.
- **Interrupteurs** *(décidé en principe ; noms provisoires)* : général des retraits, `payout_manual`, `payout_provider`, tous coupés par défaut ; aucun ne s'ouvre seul après migration, redémarrage ou mise à jour (§3.4).
- **Seuils** *(décidé)* : minimum et maximum par devise, seuil de seconde validation, réglables par le Superadmin côté serveur.
- **Permission** *(décidé en principe)* : une permission distincte pour valider et exécuter les retraits ; l'apporteur crée et annule seulement ses propres demandes ; confirmation supplémentaire pour valider, rejeter ou exécuter.
- **Mode via l'API** *(décidé en principe)* : webhooks signés, idempotence, référence unique, réconciliation (§18.1) ; ouverture conditionnée à des tests réels documentés et à un réglage explicite du Superadmin.

## Découpage (une PR par étape ; chaque étape attend son autorisation)
1. **Demande et contrôle du solde (niveau C probable : migration 109)** : table des demandes et enregistrement du moyen de paiement, retour arrière `scripts/rollback/109_*_down.sql` (placé avant 108 dans l'ordre des retours arrière), service de création, d'annulation et de lecture, seuils, interrupteurs coupés par défaut, permission, routes (apporteur : enregistrer son moyen de paiement, créer, lister, annuler ; équipe : lister), tests PostgreSQL (solde insuffisant, seuils, doublons, concurrence, devises, interrupteur coupé). **Aucun versement et aucune écriture au journal.**
2. **Validation et exécution manuelle** : vérification du moyen de paiement par l'équipe, validation ou rejet (permission dédiée, confirmation supplémentaire, seconde validation au-dessus du seuil, journal d'audit), exécution manuelle avec saisie de la référence obligatoire, écriture `PAYOUT` négative liée, écriture des frais, régularisation en cas d'annulation ou d'échec ; derrière `payout_manual`. Niveau C si une migration est nécessaire, sinon A.
3. **Écrans** (proposé, à confirmer) : demande et historique côté apporteur ; rubrique « Retraits » de l'Owner Center (§22, rubrique 18) ; recette navigateur (clair, sombre, mobile, état vide).
4. **Exécution via l'API du fournisseur** (proposé, à confirmer ; le propriétaire a demandé les deux modes, la fiche les sépare par prudence) : derrière `payout_provider`, **seulement après des tests réels** du fournisseur retenu.

## Critères d'acceptation (proposés)
- [ ] Retraits, mode manuel et mode via l'API coupés par défaut ; sans action du Superadmin, aucune demande ni écriture nouvelle (y compris après migration, redémarrage, nouvelle installation).
- [ ] Une demande ne dépasse jamais le disponible du journal moins les demandes ouvertes, par devise ; deux demandes simultanées ne peuvent pas dépasser le solde.
- [ ] Seuils minimum et maximum appliqués côté serveur ; aucun montant ni statut lu du navigateur.
- [ ] Seuls Orange Money, Wave et Moov Money sont acceptés ; un moyen de paiement non vérifié ne peut pas recevoir de retrait ; un changement de numéro remet le moyen en vérification.
- [ ] Au-dessus du seuil de seconde validation, une seconde validation du Superadmin est exigée côté serveur.
- [ ] Aucune somme entre devises ; paiements d'essai (`fake`) jamais présentés comme des versements réels.
- [ ] Une demande produit au plus une écriture `PAYOUT` ; rejeu ou double clic sans effet ; aucune écriture existante modifiée.
- [ ] Une exécution sans référence de transaction est refusée ; les frais du fournisseur sont écrits à part.
- [ ] Un apporteur ne voit et ne manipule que ses propres demandes ; l'équipe n'agit qu'avec la permission dédiée ; aucun solde modifiable directement.
- [ ] Validation, rejet et exécution journalisés avec leur auteur.
- [ ] `npm test` vert ; si migration : appliquée, retour arrière, réappliquée sur PostgreSQL 16 local ; recette navigateur des écrans (étape 3).
- [ ] Aucun opérateur déclaré disponible pour un versement automatique sans test réel consigné.

## Hors périmètre
Tout code et toute migration avant autorisation ; paiement réel ; transactions immobilières (lot 6) ; commissions sur locations et ventes ; modification de `ci.yml` ; production, Neon, Render ; exécution du script de reprise des commissions.

## Risques et précautions
- La migration 109, si elle existe, s'applique au démarrage du serveur : sauvegarde ou branche Neon avant déploiement ; niveau C (clic du propriétaire) ; déploiement manuel (Auto-Deploy désactivé).
- **Argent réel** : une erreur de montant, de bénéficiaire ou de doublon ne se corrige que par une écriture liée et un nouveau versement. D'où les interrupteurs coupés par défaut, l'idempotence et les tests de concurrence.
- Soldes incomplets tant que la reprise des commissions n'est pas exécutée (question 8).
- Aucun index sur `entry_type`, `currency` ni `beneficiary` : le calcul d'un solde peut ralentir si le journal grossit ; index = migration, niveau C, seulement si la lenteur apparaît.
- Obligations réglementaires locales sur les versements de commissions : confirmation du propriétaire en attente (question 7) ; l'agent n'est pas juriste.
- Frais du fournisseur absorbés : coût proportionnel au volume de retraits.
- Un solde affiché ne vaut pas promesse de paiement tant que les retraits ne sont pas ouverts.

## Étapes
- [x] Fiche rédigée (2026-12-01), décisions de découpage et de mode de paiement du propriétaire consignées
- [x] Réponses aux questions 1 à 9 (2026-12-01, « je valide tout ») ; questions 7 et 8 : actions du propriétaire en attente (conditions d'ouverture des retraits)
- [x] Étape 1 (demande et contrôle du solde) : « CONTINUER TASK-014 étape 1 » (2026-12-01, niveau C) ; réalisée sur `feature/task-014-etape1-demandes`, PR n°79 fusionnée par le propriétaire ; `npm test` 771/771 sur PostgreSQL 16 et migration 109 appliquée/retirée/réappliquée sont des résultats consignés par l'agent précédent, non réexécutés dans cette session. Détail : `docs/RETRAITS.md`
- [x] Étape 2 (validation et exécution manuelle) : autorisée le 2026-12-01 ; réalisée et fusionnée via les PR n°83 et n°85 (migration 110, CI réussie).
- [x] Étape 3 (écrans) : autorisée le 2026-12-01, niveau A ; réalisée sur `feature/task-014-etape3-ecrans`, PR n°90 fusionnée dans `main` (commit `7d3523a`). CI après fusion réussie sur `976659d` : `npm ci`, `stamp-sw:check`, `npm test` 796/796. Recette navigateur non exécutée ; à faire avant ouverture fonctionnelle.
- [x] Étape 4 (API PayDunya) : autorisée le 2026-12-01 ; PR n°92 fusionnée par le propriétaire le 2026-12-01 (commit `496fa62a5bbc87afcc34cba0605f3f83a59833ee`). Migration additive 111, client PUSH, routes, callback SHA-512, statut durable, écrans Owner Center et suivi apporteur. CI finale workflow n°1191 : 813/813, 0 échec, 0 ignoré. Aucun paiement réel.

## Résultats de tests
| Commande | Résultat | Date | Notes |
|---|---|---|---|
| Aucune | Non exécuté | 2026-12-01 | Fiche seule, aucun code |
| `npm test` (PostgreSQL 16.x, bac à sable de l'agent) | 771/771, 0 échec, 0 ignoré | 2026-12-01 | Étape 1 ; `test/payout-rules.test.js` 4/4 et `test/payouts-pg.test.js` 1/1 non ignorés |
| Migration 109 : appliquée, retour arrière, réappliquée, relancée | Réussi | 2026-12-01 | `scripts/rollback/109_demandes_retrait_down.sql` |
| `npm run stamp-sw:check` | Réussi en CI sur le HEAD de la PR n°92 | 2026-12-01 | Workflow n°1191 ; branche complète validée avant fusion |
| GitHub Actions — PR n°92, workflow n°1180 | Réussi : 813/813, 0 échec, 0 ignoré | 2026-12-01 | `npm ci`, `npm run stamp-sw:check`, `npm test` ; SHA `5bd7378a85f8f17432b5b0fc6ca65e20509aaa3b` |
| Tests PayDunya simulés | Réussis en CI | 2026-12-01 | `test/paydunya-payouts.test.js`, `test/paydunya-payout-config.test.js`, `test/paydunya-payout-service.test.js`, `test/paydunya-payout-ui.test.js` ; intégration PostgreSQL incluse dans `npm test` |
| GitHub Actions — PR n°83 et n°85 | Réussi | 2026-12-01 | Contrôles `test` réussis ; nombre de tests non consigné dans cette fiche |
| GitHub Actions — `main` (`169530ab`) | Réussi | 2026-12-01 | Dernier workflow CI consulté, 03:48 UTC ; détail des tests non comptabilisé ici |

## Réalisé et vérifié par CI
Étapes 1 à 4 fusionnées (migrations 109, 110 et 111 ; demandes, validation, exécution manuelle, écrans et intégration PayDunya). PR n°92 fusionnée ; workflow n°1191 réussi : 813/813, 0 échec, 0 ignoré. Recette navigateur, paiements réels et production non exécutés/vérifiés.

## Reste à faire
- Recette navigateur de l'étape 3 : clair/sombre, ordinateur/mobile, état vide ; non effectuée dans cette session.
- Recette navigateur : clair/sombre, ordinateur/mobile, état vide ; non effectuée.
- Confirmer auprès de PayDunya l'accès au déboursement Mali et la disponibilité d'un environnement de test avant tout essai externe.
- Avant ouverture réelle des retraits : confirmation réglementaire au Mali et exécution de la reprise des commissions.

## Prochaine action exacte
L'implémentation des étapes 1 à 4 est fusionnée (PR n°92) et la CI finale est réussie (813/813). Prochaine action : recette navigateur et clarification avec PayDunya sur l'accès au déboursement Mali et l'environnement de test. Avant toute ouverture réelle : confirmation réglementaire au Mali, reprise des commissions, validation du compte PayDunya et essais fournisseur supervisés.
