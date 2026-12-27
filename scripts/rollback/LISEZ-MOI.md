# Retours arrière des migrations

Un script `NNN_nom_down.sql` annule la migration `migrations/NNN_nom.sql`. **Ils ne sont jamais lancés automatiquement** (ni par `npm run migrate`, ni au démarrage de Render).

## Avant de lancer
1. **Sauvegarde** : créer une branche Neon (point de retour instantané) ou exporter les tables concernées. Chaque script indique en tête ce qu'il supprime.
2. Retirer d'abord le code qui utilise les tables ou colonnes concernées (ou revenir à la version précédente du site), sinon l'application affichera des erreurs.

## Lancer
Du **plus récent au plus ancien** (un script ne doit pas être lancé tant que les migrations plus récentes qui en dépendent sont en place) :

```
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/rollback/065_permissions_contenu_offres_owner_down.sql
```

- Chaque script est une transaction : en cas d'erreur, **rien n'est modifié**.
- Il efface aussi sa ligne dans `_migrations`, donc `npm run migrate` peut le rejouer ensuite.
- Aucun script n'utilise `cascade` : une dépendance inattendue fait échouer le script au lieu de supprimer d'autres données.

## Scripts qui refusent volontairement
| Script | Échoue s'il existe… | À faire avant |
|---|---|---|
| 038 | des signalements en `IN_PROGRESS`, `RESOLVED` ou `CLOSED` | les clôturer ou les rouvrir |
| 046 | des campagnes de type `SIDEBAR` | les supprimer |
| 052 | des annonces « Local commercial » ou « Bureau » | les recatégoriser |
| 069 | des réclamations sans annonce liée | les exporter puis les supprimer |
| 135 | des dossiers ou événements de modération publicitaire | conserver l'historique ; le rollback est volontairement refusé |

## Dépendances qu'un script ne détecte pas
Ces dépendances ne bloquent pas le script ; elles cassent l'application si l'ordre n'est pas respecté.
| Migration | Dépend de | Conséquence si on annule l'autre d'abord |
|---|---|---|
| 110 (validation/exécution des retraits) | 109 (`ika_payout_requests`) et 106 (`ika_financial_entries`) | annuler la 110 **avant** la 109 et avant la 106 ; le script refuse s'il reste des écritures liées aux demandes ou des demandes payées/échouées après paiement. Exporter les données et retirer d'abord le code de l'étape 2 (voir l'en-tête du script). |
| 109 (demandes de retrait) | `ika_referral_partners` (migration 104) : clé étrangère de `ika_payout_methods` | le retour arrière de la 104 échoue tant que la 109 est en place : annuler la 109 **avant** la 104 (et avant la 108, ordre normal). Le script 109 refuse s'il reste des demandes ouvertes ou payées ; retirer d'abord `server/services/payouts.js` et `server/routes/economy-payouts.js`. |
| 108 (commissions d'apporteurs au journal) | colonnes ajoutées à `ika_financial_entries` (migration 106) | annuler la 108 **avant** la 107 et la 106 ; les écritures « REFERRAL » restent dans le journal mais perdent leur lien vers la commission (les exporter avant, voir l'en-tête du script). Retirer d'abord `server/services/referral-journal.js`. |
| 106 (journal financier) | colonnes `ika_payments.currency` et `order_id` (migrations 100 et 101) | le déclencheur de la 106 lit ces colonnes : tout changement de statut d'un paiement échoue. Annuler la 106 **avant** la 101 et la 100. |

## Migrations sans script (volontaire)
- **001 à 015** : socle (utilisateurs, annonces, paiements…). Les supprimer détruirait les données principales.
- **016** : consentement et droits ; contient le nom du client sur les factures (obligation comptable) et l'état des suppressions de compte.

Pour ces migrations, le seul retour sûr est la **restauration d'une sauvegarde**.

## Comment c'est vérifié
- `test/rollback-scripts.test.js` (sans base) : toute migration à partir de 017 doit avoir son script, qui doit effacer sa ligne `_migrations`, ne pas utiliser `cascade`, et être transactionnel.
- Essai sur un vrai PostgreSQL (BUG-002, voir `Important/SUIVI.md`) : après chaque script de 065 à 017, schéma **et** données identiques à l'état précédent ; puis rejeu des migrations 017 à 065 : état final identique.

## Migrations 001 à 016 : pas de script de retour arrière
Ce sont les fondations (utilisateurs, annonces, engagement, sécurité, recherche, confiance, paiements, fichiers, brouillons, historique des prix, alertes, blocages, remboursements, consentements). Les défaire supprimerait les données de base du site : **aucun script n'est fourni volontairement**. Le seul retour possible est une **restauration** : branche Neon (point de retour) ou dernière sauvegarde (`BACKUP_DIR`, sauvegarde automatique toutes les 24 h, à vérifier depuis le centre de contrôle).


## Migration 148 — reprise de campagne après modération
- Fichier : `148_campaign_moderation_auto_resume.sql`.
- Retour arrière protégé : `148_campaign_moderation_auto_resume_down.sql`.
- Le rollback refuse si une campagne utilise encore `CAMPAIGN_REVIEW` ou si les événements `PAUSED_CAMPAIGN_REVIEW` / `RESUMED_CAMPAIGN_REVIEW` existent.
- Migration préparée sur une branche de travail ; ne pas exécuter sans sauvegarde, vérification de l'état `_migrations` et validation du propriétaire.

## Migration 149 — mise en avant professionnelle
- Fichier : `149_professional_partner_boost.sql`.
- Retour arrière protégé : `149_professional_partner_boost_down.sql`.
- Refuse le rollback si une formule a été configurée/activée, achetée ou si une mise en avant est active.

## Migration 150 — pause sponsoring pendant sanction annonceur
- Fichier : `150_campaign_account_sanction_pause.sql`.
- Retour arrière protégé : `150_campaign_account_sanction_pause_down.sql`.
- Le rollback refuse si une campagne ou un événement conserve l'historique de pause/reprise `ACCOUNT_RESTRICTED`.
- Migration préparée sur `Nouvelle/Conception_de_sponsoring`, non exécutée ; sauvegarde et vérification de `_migrations` requises avant toute application.
