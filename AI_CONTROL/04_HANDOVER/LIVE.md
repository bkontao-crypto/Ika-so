# Relais — mise à jour du 04/12/2026 — TASK-025 / audit interne

- Rapport : `AI_CONTROL/08_REPORTS/2026-12-04_AUDIT_BRANCHES_INTERNES_JOURNAUX.md`.
- Branche documentaire : `audit/task-025-internal-audit-logs-2026-12-04`.
- Constats prioritaires : E09 (migration 061) ne protège pas UPDATE/DELETE/TRUNCATE ; routes avalent des erreurs d'audit ; opérations Trust et certaines opérations de modération mutent puis auditent hors transaction ; `dismissReport` ne vérifie pas la ligne modifiée.
- `ika_admin_audit` : schéma protégé en ajout seul par migration 022, mais aucune insertion applicative repérée hors fonction de purge ; `accounts.audit` écrit dans `ika_audit`.
- Aucun code ni migration modifiés ; aucune base réelle consultée, aucun accès Render/Neon, aucun secret, aucune migration ni déploiement.
- PR #151 : CI verte sur le HEAD connu, brouillon/non fusionnée. PR #150 : correction restore avec CI verte, brouillon/non fusionnée.
- Prochaine action : préparer un correctif atomique et testable pour journaux E09/Trust/modération, sur branche distincte.

# Relais IKA SÔ — mise à jour du 04/12/2026

- PR #150 : correction DNS rebinding/TOCTOU sur `scripts/restore-check.sh`, commit `a9fca086b9337ebe884632965f3b312a893562ac`. CI #3310 (push) et #3311 (pull_request) réussies : 926 tests, 0 échec, 0 ignoré ; `stamp-sw:check` et `npm ci` réussis. PR brouillon, non fusionnée.
- PR #151 : documentation de la revue de gardes de services TASK-025, lot 5 ; brouillon, non fusionnée. Revue initiale de 8 services consignée dans la matrice. CI de la branche documentaire à vérifier avant validation.
- Poursuite : vérifier les contrôles des services restants, puis construire les tests HTTP par rôle pour les 216 endpoints runtime.
- Aucun accès Render/Neon/production, aucun secret, aucune sauvegarde/restauration réelle, aucune migration ni aucun déploiement.

---

# Carte de relais — IKA SÔ

## Mission active — TASK-025 (04/12/2026)
- PR #147 fusionnée par le propriétaire : garde DNS/IP/port anti-production et isolation des identifiants PostgreSQL.
- PR #148 brouillon, CI #3282/#3283 réussies : réservation newsletter libérée si la lecture des abonnés échoue.
- PR #149 brouillon, CI #3286/#3287 réussies : réservations e-mail/SMS libérées après échec fournisseur ; limites conservées après succès.
- PR #150 brouillon, branche fix/task-025-pin-restore-endpoint-2026-12-04 : prévention du DNS rebinding via PGHOSTADDR épinglé sur l'adresse vérifiée ; isolation de PGHOSTADDR hérité dans backup.sh et les outils non connectés.
- CI PR #150 : premières exécutions ont signalé des défauts de fixtures/tests, corrigés ; exécution du HEAD actuel en cours.
- Aucun accès Render/Neon/production, aucun secret réel, aucune sauvegarde/restauration réelle, aucune migration, aucun déploiement. Fusion réservée au propriétaire.
- Suite : confirmer la CI #150, puis poursuivre la revue des services staff restants et la couverture HTTP par rôle.

## Mission active — TASK-025 / newsletter et notifications (04/12/2026)
- PR #147 fusionnée par le propriétaire ; garde anti-production de restauration PostgreSQL intégrée.
- PR #148 en brouillon : corrige le verrou de newsletter qui restait actif après un échec de lecture des abonnés, avant tout envoi.
- Fichiers code : server/services/stats.js, test/newsletter-send.test.js.
- Tests ajoutés : réservation libérée en cas d'erreur de lecture ; erreur initiale préservée si la libération échoue.
- CI PR #148 : à vérifier sur le HEAD final.
- Branche de travail : fix/task-025-newsletter-reservation-2026-12-04.
- Aucun e-mail réel, aucun accès Render/Neon/production, aucun secret, aucune migration, aucune fusion ni aucun déploiement.
- Prochaine action : lire la CI de PR #148, corriger les échecs éventuels, puis auditer les réessais et quotas de server/lib/notifier.js.

## Travail complémentaire — TASK-021 (04/12/2026)
- Reprise autorisée par directive explicite du propriétaire ; branche fraîche `feat/task-021-centre-superadmin`, issue du `main` actuel.
- Quatre commandes centralisées, onze réglages en lecture seule, six familles, états actifs non vérifiés ; file des alertes quotidiennes suspendue sans perte lorsque le réglage global est OFF.
- Tests adaptés/ajoutés ; CI et recette restent à contrôler. PR à préparer. Aucun merge, déploiement ni changement de production.
- Fiche : `AI_CONTROL/03_TASKS/TASK-021_CENTRE_SUPERADMIN_HYBRIDE.md`.


## Relais — régularisation des branches TASK-025 (05/12/2026)
- Base : main `ca4953d36dc5db835cdac645184082de4abb3594`.
- E09 : PR #174 ouverte, branche réconciliée depuis main ; migration 132, test PostgreSQL et rollback non destructif. CI #3846 réussie.
- Trust/modération : PR #175 ouverte, branche réconciliée depuis main ; mutations métier et journaux historiques/E09 regroupés dans les transactions, tests ciblés repris. CI #3849 en cours au dernier contrôle.
- Anciennes PR #153/#154 et #155/#156 fermées comme versions remplacées ; branches historiques conservées.
- Ne pas ajouter les trois fichiers de suivi partagés dans les PR de code. Les synchroniser uniquement depuis une PR documentaire centrale.
- Aucune fusion dans main, aucun déploiement, aucune action sur Render/Neon/production.


## Relais — newsletter et notifications régularisées (05/12/2026)
- PR #177 : fusion des lots newsletter #160/#161/#162 ; livraison, historique de consentement et lots de 500 dans une seule branche.
- PR #178 : fusion des lots notifications #163/#164 ; portefeuille prépayé et isolation e-mail/SMS/WhatsApp dans une seule branche.
- Anciennes PR #160 à #164 fermées comme versions remplacées ; branches historiques conservées.
- CI #177 et #178 à contrôler sur leurs HEAD réconciliés. Aucune fusion dans main, aucun paiement ni envoi externe réel, aucun déploiement.


## Branches orphelines — état au 05/12/2026
- #179 reprend le plafond Premium des délégations avec migration 124 ; CI réussie.
- Boutons Appeler/WhatsApp : le correctif est déjà dans main ; branche historique redondante.
- TASK-011 : déjà entièrement intégré dans main (étapes 1 à 4, migrations 107/108, service, journal, routes, écran et tests). L'ancienne branche de service est redondante et sa migration 108 ne doit pas être reprise.
- Règles Premium : reprise sélective depuis main dans PR #181 ; CI réussie, 959 tests réussis, 0 échec. Correctifs : rapprochement transactionnel du remboursement à l'étape 2, exception téléphone cohérente, contrôle CinetPay et échappement du reçu.
- Deux Superadmin : ancien comptage dépassé par les emplacements `superadmin_slot`.
- Trois branches de documentation anciennes et deux branches WhatsApp identiques conservées ; 37 branches déjà intégrées conservées comme candidates au nettoyage.
- Aucune suppression de branche ; aucune fusion dans main ; aucun déploiement.


## CI — état final des lots réconciliés (05/12/2026)
- PR #174 E09 : CI réussie, ouverte en brouillon.
- PR #175 Trust/modération : fermée et remplacée par #182 après la fusion de #178.
- PR #177 Newsletter : remplacée par #183 après la fusion de #178 ; CI en cours.
- PR #178 Notifications/portefeuille : fusionnée par le propriétaire dans main.
- PR #179 Plafond des délégations Premium : CI réussie, ouverte en brouillon.
- PR #176 documentation : CI réussie sur le dernier HEAD vérifié.
- PR #181 Premium : CI réussie, 959 tests réussis, 0 échec.
- PR #182 Trust/modération recalée : CI réussie, 965 tests réussis, 0 échec.
- PR #183 Newsletter recalée : CI réussie, 965 tests réussis, 0 échec.
- PR #169 : service worker nettoyé, empreinte validée ; CI réussie, 958 tests réussis, 0 échec.
- PR #170–#173 : CI réussies et branches fusionnables, aucun conflit détecté.


## Autres branches historiques — clôture de l'audit (05/12/2026)
- Audit initial phase 0 : contenu déjà couvert par PR #125 fusionnée ; branche redondante.
- Reprise services batch 5 : documentation seule, PR #151 fermée, aucun code à porter.
- Audit badge Étoile du 26/11 : non fusionné ; ses points sont remplacés par l'audit initial actualisé du 02/12 déjà présent dans main.
- Sécurité deux Superadmin : ancienne logique de comptage remplacée par les emplacements `PRINCIPAL` et `SECONDARY`.
- Deux branches WhatsApp : même SHA et aucune avance sur main.
- Aucun effacement de branche ; conservation de l'historique.
