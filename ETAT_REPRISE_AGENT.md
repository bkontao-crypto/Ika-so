# ÉTAT DE REPRISE AGENT — IKA SÔ

- Dernière mise à jour : 29 novembre 2026 (UTC) — nombre d'annonces par formule fusionné dans `main`
- Branche : `main` (`0a5b492`) : PR #30 (première partie) et PR #31 (suite : champ du produit, limite 1 à 1000, test PostgreSQL, documents), fusionnées par le propriétaire ; GitHub Actions : 2 checks `test` au vert sur la PR #31.
- Statut général : fusionné ; deux choix de conception restent à valider par le propriétaire (§4).
- Les fiches précédentes sont dans l'historique git de ce fichier.

## 1. Dernière tâche
Demande du propriétaire : nombre d'annonces réglable par formule. Réalisé : le champ `quantity` du produit (migration 098) devient « annonces incluses par achat » ; la commande le fige (migration 103, `ika_order_items.listings_included`). PUBLICATION : crédits = annonces incluses × achats (vide = 1 par achat, comme avant). SUBSCRIPTIONS : annonces en plus du quota gratuit, valables toute la durée achetée (vide = Premium seul). SPONSORED : une annonce par achat, champ ignoré. Remboursement : crédits libres de la commande retirés. Règles : `ARCHITECTURE_MONETISATION.md` §11.

## 2. Fichiers modifiés
- Nouveaux : `migrations/103_annonces_par_formule.sql`, `scripts/rollback/103_annonces_par_formule_down.sql`, `test/annonces-par-formule-rules.test.js`, `test/annonces-par-formule-pg.test.js`.
- Modifiés : `server/lib/publication-credits.js`, `server/services/{orders,economy-activators,monetization}.js`, `public/js/owner/v-economy.js` (champ « Annonces incluses »), `public/js/pages/formules.js` (affichage), `SUIVI_EXECUTION.md`, `ARCHITECTURE_MONETISATION.md`, cette fiche.

## 3. Vérifications
- `npm test` avec PostgreSQL 16 local : 680 réussis, 0 échec, 0 ignoré. `npm run stamp-sw:check` : à jour.
- Scénarios PostgreSQL : validation 1 à 1000, nombre exposé au catalogue, nombre figé (changer le produit ne touche pas une commande payée), achats multiples, abonnement 30 et 60 jours, remboursement de publication et d'abonnement.
- GitHub Actions, PR #31 : 2 checks `test` réussis (PostgreSQL 16).
- Non exécuté : navigateur (formulaire du produit et page `#/formules`), production, CinetPay/PayDunya réels.

## 4. Points ouverts / décisions à confirmer par le propriétaire
- Décisions prises par l'agent, non validées : abonnement = annonces EN PLUS du gratuit, valables toute la durée achetée (durée × achats) ; mise à la une = une annonce par achat ; champ vide = comportement d'avant.
- Un crédit d'abonnement se consomme comme les autres : seulement si le module PUBLICATION et la catégorie du compte sont ouverts. À décider : lier ou non cette ouverture à l'abonnement.
- Choix de conception 3B (crédits, période à partir de la validation, retour dans le quota après la période, crédit gardé si refus, crédits utilisés non repris au remboursement) : non encore validés.
- La prolongation gratuite existante (30 jours) s'applique aussi aux annonces payées ; le texte du formulaire annonce « 45 jours sans date de fin » même pour une annonce payée.
- Constaté, non modifié : le plafond ne compte pas les annonces programmées et n'est pas revérifié au renvoi ou à la prolongation ; deux envois simultanés peuvent passer sur la dernière place gratuite.
- Paiement des commandes en XOF seulement. Abonnements : avantages agences (§5.2) et états « Suspendu », « Résilié », « Expirant prochainement » non gérés. Emplacements de sponsoring (§6.2) non gérés.
- Antérieurs : écran des contacts centralisés absent ; `retention.js` contre « aucune suppression définitive » ; `docs/EXPIRATIONS_ANNONCES.md` §6 ; `docs/` des écarts d'annonces expirées (PR #29).

## 5. Prochaine tâche exacte
1. Faire valider par le propriétaire les points du §4 (abonnement, ouverture du module PUBLICATION, choix de conception 3B) ; recette navigateur du formulaire du produit et de `#/formules`.
2. Ensuite, Phase 4 : apporteurs d'affaires. Les règles ne sont pas dans le dépôt (une ligne dans `AUDIT_SYSTEME_ECONOMIQUE.md`) : demander au propriétaire la section du cahier d'ordonnance avant de coder.

## 6. Fichiers que le prochain agent doit consulter
1. Cette fiche.
2. `SUIVI_EXECUTION.md` — tableau « Système économique ».
3. `ARCHITECTURE_MONETISATION.md` — §9 à §11.

## 7. Instructions au prochain agent
- Avant toute modification, vérifier les fichiers de suivi et les mises à jour des autres (`git fetch`, `main` et la branche). Mettre cette fiche à jour à chaque tâche.
- Toujours lire `migrations/` avant de nommer une migration. Prochaine migration libre : 104. Retours arrière du plus récent au plus ancien : 103, 102, 101, 100, 099, 098, 097.
- Rien sur `main`, la base de production ou Render sans autorisation. Ne pas résoudre un conflit dans l'éditeur web GitHub.
- Après toute modification de `public/` : `npm run stamp-sw` puis `stamp-sw:check`.
- Toute monétisation reste désactivée par défaut. Ne jamais présenter un paiement d'essai comme réel. Distinguer tests réussis, échoués, non exécutés.
