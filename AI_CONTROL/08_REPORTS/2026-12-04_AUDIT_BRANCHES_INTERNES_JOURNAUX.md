# TASK-025 — Vérification des branches internes et des journaux d'audit
Date : 4 décembre 2026
Base examinée : `main`, commit de base connu `68724d0acf7404f71627188a90457c7977d09ee9`
Branche de documentation : `audit/task-025-internal-audit-logs-2026-12-04`
Périmètre : branches métier, transactions, contrôles d'existence/concurrence, appels d'audit, migrations et tests associés.
Aucune base de production n'a été consultée.

## 1. Synthèse

La revue confirme que plusieurs flux sensibles sont correctement atomiques : décision d'annonce, sanction de compte, changement de rôle staff, mise à la une et modération des avis. En revanche, des opérations de confiance/modération et plusieurs appels de journalisation restent non atomiques ou non bloquants.

**Aucun changement applicatif ni aucune migration n'a été exécuté dans ce lot.** Les constats ci-dessous sont documentaires et doivent être corrigés dans des lots de code séparés, avec tests de panne/rollback.

## 2. Points correctement protégés

| Flux | Contrôle observé | Résultat |
|---|---|---|
| `moderation.decide` | permission `moderation.review`; approbation/rejet dans une transaction avec événement et `accounts.audit`; rejet concurrent refusé si l'annonce n'est plus PENDING | Conforme sur les branches examinées |
| `moderation.setAccountStatus` | permission `moderation.restrict`; interdiction de se sanctionner; contrôle du rang cible; statut, masquage des annonces, fermeture de sessions et audit dans une transaction | Conforme sur les branches examinées |
| `moderation.setStaffRole` | SUPERADMIN; verrou advisory; relecture des droits sous verrou; contrôle des deux slots et du dernier titulaire; mise à jour et audit dans une transaction | Conforme sur les branches examinées, sans remplacer les scénarios de concurrence en base réelle |
| `moderation.setFeatured` | permission `contenu.gerer`; état annonce contrôlé; verrou advisory et plafond; mutation et audit dans une transaction | Conforme sur les branches examinées |
| `reviews.hide` / `dismissReports` | permission `moderation.review`; existence verrouillée; masquage/clôture des signalements/audit dans la même transaction; 404 sans audit pour avis absent | Couvert par `test/reviews-moderation-atomic.test.js` |

## 3. Écarts confirmés

### P1 — Journal E09 non protégé en ajout seul au niveau PostgreSQL
Fichiers : `migrations/061_moderation_audit.sql`, `server/services/moderation-audit.js`.

La migration 061 crée `ika_moderation_audit` et ses index, mais ne crée aucun trigger interdisant UPDATE, DELETE ou TRUNCATE. Le commentaire et les rapports E09 décrivent pourtant la table comme « append-only ». À l'inverse, la migration 022 implémente explicitement des triggers de protection pour `ika_admin_audit`.

Conséquence : la propriété append-only annoncée pour le journal E09 n'est pas garantie par le schéma de la migration 061. Ajouter une migration additive avec garde UPDATE/DELETE/TRUNCATE et tests SQL ; définir séparément une éventuelle procédure de rétention autorisée et tracée.

### P1 — Des routes déclarent l'audit comme « meilleur effort » et masquent les erreurs
Fichier : `server/routes/index.js`, routes autour des lignes 1533–1611.

Les actions suivantes exécutent la mutation métier, puis appellent `moderationAudit.log(...).catch(() => {})` :
- décision d'annonce ;
- mise à la une / retrait de la une ;
- rejet de signalement ;
- masquage de commentaire ;
- sanction / réactivation de compte ;
- changement de rôle staff ;
- décision de justificatif / badge ;
- révocation de badge.

Si l'insertion du journal échoue, la route répond tout de même comme si l'opération avait été correctement tracée. L'action et le journal peuvent donc diverger sans alerte. Le PUT des réglages Superadmin appelle aussi le journal après la mutation, mais sans transaction commune ; l'échec du journal peut faire échouer la réponse alors que le réglage est déjà enregistré.

Correction recommandée : déplacer l'écriture d'audit dans la transaction métier, ou définir explicitement une stratégie outbox fiable ; supprimer les `.catch(() => {})` sur les journaux de conformité et tester l'échec d'insertion.

### P1 — Opérations Trust non atomiques entre données métier et journal
Fichier : `server/services/trust.js`.

- `decideProof` met à jour la preuve, puis éventuellement le badge sur l'annonce ou le profil, puis écrit `ika_audit`, en requêtes séparées. Un échec intermédiaire peut laisser une preuve ACCEPTED/REFUSED sans mise à jour du badge, ou sans trace d'audit.
- `revokeBadge` modifie le badge puis journalise séparément ; un échec d'audit laisse le badge retiré sans trace. Les UPDATE ne vérifient pas `RETURNING` pour confirmer l'existence de la cible.
- `blacklistAdd` insère la liste noire, bannit éventuellement plusieurs comptes, ferme leurs sessions, puis journalise, sans transaction globale. Une panne en cours peut laisser une liste noire partiellement appliquée.
- `blacklistRemove` supprime puis journalise séparément et ne vérifie pas qu'une ligne a effectivement été supprimée.

Correction recommandée : transactions PostgreSQL englobant mutation(s) et audit ; contrôles de lignes affectées ; tests simulant une panne à chaque étape et vérifiant le rollback.

### P1 — Modération de signalements/commentaires non atomique et signalement inexistant accepté
Fichier : `server/services/moderation.js`.

- `dismissReport` exécute UPDATE puis `accounts.audit` séparément ; il ne vérifie pas le nombre de lignes modifiées. Un identifiant inexistant peut donc produire une réponse OK et une trace d'action sans signalement traité.
- `hideComment` vérifie l'existence du commentaire, mais l'UPDATE et l'audit sont deux opérations indépendantes ; une panne d'audit survient après masquage effectif.

Correction recommandée : UPDATE ... RETURNING dans une transaction commune avec audit ; 404 si aucune ligne n'est modifiée ; tests de rollback.

### P2 — Service d'audit E09 tolère silencieusement les paramètres manquants
Fichier : `server/services/moderation-audit.js`, test : `test/duplicates-moderation-audit.test.js`.

`log` renvoie `null` sans erreur si actorId, action ou targetType manque. Le test valide volontairement ce comportement. Cela peut cacher un appel d'audit mal formé ; combiné aux appels non bloquants des routes, le défaut peut rester invisible.

Correction recommandée : séparer un mode explicitement optionnel d'un mode obligatoire ; pour les actions sensibles, rejeter les champs manquants et faire échouer la transaction.

### P2 — `ika_admin_audit` a son schéma protégé, mais aucune écriture applicative repérée
Fichiers : `migrations/022_audit_admin.sql`, `server/services/accounts.js`, `server/services/user-center.js`.

La migration 022 protège `ika_admin_audit` contre UPDATE/DELETE/TRUNCATE et prévoit une purge tracée. La recherche du code applicatif pour `INSERT INTO ika_admin_audit` n'a trouvé que l'INSERT de la fonction SQL de purge dans la migration 022. En parallèle, `accounts.audit` écrit dans `ika_audit`, et le centre utilisateur lit les trois sources `ika_audit`, `ika_moderation_audit` et `ika_admin_audit`.

Conséquence probable : les événements administratifs courants continuent d'alimenter `ika_audit`, tandis que la source `ika_admin_audit` n'est pas alimentée par les actions applicatives ordinaires. Le flux « Administration » peut donc être incomplet. Ce constat est fondé sur la recherche du dépôt ; il reste à confirmer par un test sur une base de test migrée, pas par inspection de production.

Correction recommandée : définir la source de vérité et brancher les actions sensibles sur `ika_admin_audit` avec acteur, rôle, action, cible, anciennes/nouvelles valeurs, résultat et source ; ne pas dupliquer sans politique claire entre journaux.

## 4. Couverture de tests observée

- `test/reviews-moderation-atomic.test.js` : six tests couvrent transaction, avis absent, permission, journal et rollback.
- `test/duplicates-moderation-audit.test.js` : tests unitaires du service E09 (paramètres manquants, sérialisation, filtres, limites), mais pas de protection SQL append-only.
- `test/trust-agency-verification.test.js` : vérifie invalidation du badge agence lors d'un nouveau RCCM et refus d'un ancien RCCM ; ne couvre pas l'atomicité de `decideProof`, `revokeBadge`, `blacklistAdd` ou `blacklistRemove`.
- `test/featured-requests.test.js` : quelques contrôles d'action, de motif et de permission ; ne démontre pas la cohérence durable de toutes les écritures et audits en cas de panne.
- Aucun test ciblé identifié dans l'inventaire pour l'échec d'insertion du journal E09 sur les routes, le rollback de sanctions de confiance, ou les écritures courantes dans `ika_admin_audit`.

## 5. Plan correctif proposé

1. Migration additive pour protéger `ika_moderation_audit` en ajout seul ; tests PostgreSQL UPDATE/DELETE/TRUNCATE refusés.
2. Rendre atomiques `decideProof`, `revokeBadge`, `blacklistAdd`, `blacklistRemove`, `dismissReport` et `hideComment` avec leurs audits.
3. Retirer les audits « best effort » des mutations sensibles ; adopter transaction ou outbox.
4. Décider si `ika_admin_audit` devient le journal administratif de référence ; brancher les événements applicatifs et tester les données exposées dans le centre utilisateur.
5. Ajouter des tests de panne DB, concurrence et assertions de ligne affectée.
6. Étendre ensuite les tests HTTP par rôle sur les routes concernées.

## 6. Limites et sécurité

- Revue statique des branches et tests existants ; aucun scénario de panne exécuté contre une vraie base PostgreSQL dans ce lot.
- Aucun accès Render/Neon/production, aucun secret lu, aucune migration appliquée, aucune écriture ou suppression de données réelles.
- Aucun changement applicatif ; rapport et suivi uniquement.
- La CI verte de PR #151 valide la suite automatisée existante, pas les nouveaux scénarios manquants listés dans ce rapport.
