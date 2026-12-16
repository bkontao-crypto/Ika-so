# Tâche courante — TASK-025 : matrice de sécurité des routes staff

- Date : 16/12/2026.
- Branche d’intégration : `Nouvelle/Conception_de_sponsoring`, HEAD confirmé après PR #320 : `6970772b01f0b26fa1f0cb91e309f36f76fd79a8`.
- PR #311 à #320 fusionnées par le propriétaire ; PR #266 reste ouverte vers `main`, hors périmètre.
- CI PR #316, run `49699634640` : tests unitaires + intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #318, run `49704148317` : tests unitaires + intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #319, run `49705291476` : tests unitaires + intégration PostgreSQL, Docker et Service Worker réussis.
- CI PR #320, run push `49706362609` : Docker et Service Worker réussis ; job tests unitaires/intégration PostgreSQL encore en cours lors du dernier contrôle.
- Autorisation : EXEC-001 ACTIVE ; TASK-025 niveau A pour tests réversibles et documentation sur branche dédiée. Fusion réservée au propriétaire.
- Couverture déjà traitée et à ne pas dupliquer : pièces privées TASK-027/TASK-028 ; délégations Owner ; rôles/sanctions ; commissions apporteurs ; retraits ; reset-link ; permissions individuelles (PR #313/#314) ; offres et tarifs ; rapprochement/remboursement des paiements (PR #316) ; facturation notifications/crédit manuel (PR #318) ; six routes Monetization Manager (PR #319) ; lecture de la liste noire ; mutations rôles et sanctions déjà couvertes par tests existants.
- Nouvelle lacune ciblée : les routes `POST /staff/blacklist` et `POST /staff/blacklist/:id/remove` n'avaient pas de matrice HTTP dédiée, contrairement à la lecture `GET /staff/blacklist`. Elles exigent la délégation Owner `trust` puis la permission `trust.blacklist`.
- Effet sensible : l'ajout peut bannir les comptes USER correspondant au téléphone/e-mail et supprimer leurs sessions ; les mutations et audits sont transactionnels dans le service. Le test d'atomicité existant utilise une transaction simulée, pas une preuve PostgreSQL complète.
- Lot sur `test/task-025-blacklist-http-matrix-2026-12-16`, base `6970772b01f0b26fa1f0cb91e309f36f76fd79a8` : tests HTTP des mutations ajout/retrait ajoutés ; fiche d'audit et autorisation consignées. PR #321 ouverte vers `Nouvelle/Conception_de_sponsoring` ; run push `49706788850` en cours sur le HEAD initial `7b47cbc789112afbdd40aff58fde7b16053e6571`, à revérifier après le dernier commit documentaire.
- Aucun défaut d'accès effectif établi ; couverture de preuve uniquement. Aucun code métier, permission, migration, donnée persistante, bannissement/session réel, Neon/Render/production ou déploiement modifié.
- Suite : vérifier la CI du lot, ouvrir une PR vers `Nouvelle/Conception_de_sponsoring`, puis poursuivre la matrice route → délégation → permission → service → SQL → audit sur la prochaine lacune réelle.
- Restauration PostgreSQL : en attente d'une base jetable identifiée et d'une autorisation explicite.

## Garde-fous

Aucune fusion par l’agent, aucun déploiement, aucune opération Neon/Render/production, aucun paiement/SMS réel, aucun changement de `main`. Distinguer tests simulés, tests PostgreSQL et validation opérationnelle.
