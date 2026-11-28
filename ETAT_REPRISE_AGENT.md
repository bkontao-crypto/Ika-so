# ÉTAT DE REPRISE AGENT — IKA SÔ

feature/systeme-economique-ika-so
- Mise à jour : 28 novembre 2026 (UTC) — Phase 1 du système économique
- Branche : `feature/systeme-economique-ika-so` (non fusionnée ; fusion dans `main` seulement après vérification finale du propriétaire — décision C)
- Statut : Phase 1 terminée et vérifiée ; Phase 2 à faire

## Mission en cours : système économique (cahier d'ordonnance v1.0 du 28/11/2026)
- Décisions du propriétaire (28/11) : A = achats en ligne mise à la une / Premium soumis à l'interrupteur général, chacun avec son interrupteur propre (SPONSORED, SUBSCRIPTIONS) ; B = nouvelle catégorie « Propriétaire professionnel » ; C = tout sur une branche, fusion après validation finale ; D = Phase 1 d'abord.
- Numérotation des migrations (PR ouvertes le 28/11) : 096 = visites (PR #18), 097 = contacts centralisés (PR #19), 098 = monétisation Phase 1 (cette branche). Les migrations suivantes de cette branche commencent à 099. Ne jamais réutiliser 096 ou 097.
- Phase 1 livrée : voir `ARCHITECTURE_MONETISATION.md` (règle pure, Monetization Manager, migration 098, catalogue, routes `/api/staff/economy/*`, écran Owner « Gestion économique », repli permissif de `payments.js` supprimé).
- Tests : `npm test` avec PostgreSQL local (`DATABASE_URL_TEST`) → 582/582 (référence avant travaux : 573/573).
- Point ouvert : ajouter « Propriétaire professionnel » (désactivé par défaut) aux catégories de la gestion centralisée des contacts — ce code est sur la branche `feature/contacts-centralises`, non fusionnée et partie d'un autre chantier ; à faire sur cette branche, avec accord.
- Prochaine tâche exacte : Phase 2 — migration 099 `ika_commercial_orders` + `ika_order_items` (photographie prix/conditions, statuts §17.2, transitions serveur), `ika_payments.order_id` et `currency` (défaut XOF), raccord `payments.js` pour les produits du catalogue, facture, tests de paiement §29.2.
- Mise à jour : 28 novembre 2026 (UTC) — corrections de l’audit d’audience
- Branche : `main` (fusion de `fix/corrections-audit` sur accord du propriétaire ; retour arrière : `git revert -m 1 <commit de fusion>`)
- Statut : fusionné ; contrôle en ligne à faire
main

## Déclaration du propriétaire
> « Le site IKA SÔ est en cours de développement. À ce stade, je n’apporte aucune garantie sur sa conformité juridique ou réglementaire. Une fois le développement terminé et avant le lancement, je produirai les différents documents juridiques nécessaires à l’activation de toutes les fonctionnalités soumises à une loi ou à une obligation juridique. »

Texte de référence : `CAHIER_DES_CHARGES.md`. Ce n’est ni une validation juridique ni une preuve que les fonctionnalités sont éteintes.

## Intervention précédente (interrupteurs communauté)
Trois interrupteurs ajoutés au Centre des activations (15 au total), activés par défaut, bloqués par le serveur (403), sans suppression de données ni migration. Clés : `main.modules.comments|reviews|messaging`.

| Coupé | Bloqué | Reste ouvert |
|---|---|---|
| Commentaires | publier (annonces, publications) | lire, signaler, modérer |
| Avis | publier, modifier, répondre | lire, supprimer son avis ou sa réponse, signaler, modérer |
| Messagerie | écrire depuis une annonce, répondre, « Contacter » de Découvrir | lire, bloquer, débloquer, signaler |

- La coupure vaut aussi pour le Super Admin. Non concernés : réclamations, réponses aux demandes annonceur, boîte WhatsApp, formulaire d’accueil.
- Écrans : saisie remplacée par un message. Les boutons « Écrire » et « Donner mon avis » restent et mènent à ce message.
- Le serveur coupe immédiatement ; l’écran public suit après rechargement de la page (réglages en cache 60 s).

### Vérifications
- Suite complète 573/573 ; nouveau test `test/interrupteurs-communaute.test.js`, qui échoue si un blocage est retiré.
- Chromium, base jetable : activé, coupé (1366 px et 390 px), réactivé (390 px), sans débordement. Seule erreur : image d’essai absente (404).
- Après fusion : 573/573 ; marge du message revue au navigateur (boîte et conversation).
- Non vérifié : production.

## Intervention précédente
Centre des activations fusionné dans `main` (`50bec85`). Coupures CRM et Premium fusionnées (`8bbaf6f`). Contrôle en ligne non confirmé.

## Corrections de l’audit d’audience (fusionnées)
Détail : tableau final de `docs/audit/AUDIT_ANALYTICS_2026-11-27.md`.
- **Fenêtre d’inscription inchangée** : le bouton « Refuser » a été retiré (23/11, `78e7e79`) ; ne pas le remettre sans demande. « Tout refuser » reste dans « Gérer mes choix ».
- Choix valide sur l’appareil conservé à l’inscription et avec Google ; sans choix, tout accepté.
- Durée de consultation soumise au choix « Statistiques » ; texte du panneau précisé (`CONSENT_VERSION` inchangée pour ne pas effacer les choix enregistrés).
- Chemins normalisés (ajouter toute nouvelle page à `PAGE_PATHS`, un test l’exige) ; doublons 10 s ; annonce vérifiée.
- `scripts/purge-analytics.mjs` : manuelle ; jamais exécutée sur des données réelles ; durée à valider.
- Tests : 579/579 ; témoins négatifs (4) ; Chromium mobile : après « Tout refuser », choix conservé et aucun envoi ; sans choix, envois présents. Parcours Google réel et production non vérifiés.

## Points ouverts prioritaires
1. Avant lancement : désactiver ce qui n’est pas autorisé (principe 8). Tout n’a pas encore d’interrupteur confirmé ; aucun recensement complet fait.
2. Consentement à l’inscription sans refus distinct : à traiter avec le juriste avant lancement.
3. Écarts 3 à 7 de l’audit (portée du choix « Statistiques », chemins, purge, chiffres gonflables, documents périmés).
4. Corriger le nettoyage de fichiers du test `test/star-badge-pg.test.js`.
5. Finaliser et tester la récupération MFA Superadmin.
6. Prouver sauvegarde chiffrée hors serveur et restauration sur base jetable.
7. Valider les paiements et fournisseurs en réel ; recetter la production.

## Prochaine tâche exacte
Après le déploiement, le propriétaire contrôle sur le site : le Centre des activations (cases CRM et Premium comprises), une fiche annonce et l’Observatoire. Puis, à autoriser : interrupteurs manquants par petits lots (commentaires, avis, messagerie), activés par défaut, sur branche dédiée.

## Ordre de lecture à la reprise

1. `ETAT_REPRISE_AGENT.md`
2. `SUIVI_EXECUTION.md`
3. `CAHIER_DES_CHARGES.md`
4. `ARCHITECTURE_TECHNIQUE.md`
5. Seulement ensuite, les fichiers techniques du périmètre demandé.

## Consignes permanentes

- Répondre en français, de façon concise et orientée exécution.
- Économiser les tokens : lectures ciblées, pas de relecture globale inutile.
- Ne jamais affirmer une action ou un test non effectué.
- Ne pas modifier une exigence métier validée sans arbitrage explicite.
- Ne pas ajouter de dépendance, migration ou refonte sans justification et autorisation.
- Avant toute écriture : préciser périmètre, branche et risques.
- Aucune modification de `main`, base ou production sans autorisation explicite.
- Après chaque intervention significative, mettre à jour `SUIVI_EXECUTION.md` et cette fiche.
