# TASK-015 — Dossiers de transactions immobilières

## Autorisation et décisions
- Développement autorisé le 01/12/2026 par : « Commencez le développement ».
- Payeur prévu : agence ou propriétaire (modèle A).
- Bénéficiaire prévu : IKA SÔ.
- Barème : PENDING ; aucun taux fixe ou pourcentage ne doit être inventé.
- Branche : `feature/task-015-transactions`.
- Niveau C pour toute migration ; fusion réservée au propriétaire.

## Périmètre
1. Dossiers de location et de vente rattachés à l'annonce d'origine.
2. Parties identifiées : propriétaire/vendeur, locataire/acheteur, agence éventuelle et apporteur éventuel.
3. Montants déclarés, devise et date déclarée de conclusion.
4. Statuts de vérification, justificatifs et historique des décisions.
5. Règles anti-doublon, permissions, accès privé et audit.
6. Préparation de la commission sans l'activer.

## Garde-fou juridique impératif
Le document `docs/juridique/note-cadre-juridique-mali.md` décrit IKA SÔ comme plateforme d'annonces et interdit actuellement les commissions sur transaction, séquestres et acomptes sans avis juridique préalable. En conséquence, ce lot peut développer le suivi des transactions, mais aucune commission ne sera calculée, considérée exigible, inscrite dans `ika_financial_entries`, portée au portefeuille ou payable avant validation écrite d'un professionnel compétent au Mali et décision explicite du propriétaire.

## Barème
- `status = PENDING`.
- `rate = null`, `amount = null`.
- Le payeur prévu est l'agence ou le propriétaire ; il ne s'agit pas encore d'une dette.
- Les exemples chiffrés du cahier d'ordonnance sont indicatifs et ne constituent pas des taux validés.

## Statuts de transaction
Les statuts du cahier d'ordonnance sont conservés pour le suivi (déclarée, en vérification, en attente de justificatif, validée, contestée, annulée). Les statuts « commission exigible » et « commission réglée » restent inaccessibles tant que le verrou juridique est actif.

## Étapes
- Étape 1 : règles métier pures et tests, sans migration.
- Étape 2 : modèle PostgreSQL, service et routes, seulement dans une PR de niveau C ; aucune migration exécutée.
- Étape 3 : interfaces agence/propriétaire et Owner Center.
- Étape 4 : tests d'intégration, contrôle des permissions, non-régression, clair/sombre et mobile.
- Étape 5 : PR et CI ; fusion par le propriétaire.

## Interdictions
Aucune fusion par l'agent, aucun déploiement, aucune modification de production/Neon/Render, aucun paiement réel, aucune écriture financière, aucun retrait ni changement des interrupteurs TASK-014. Les retraits restent désactivés.
