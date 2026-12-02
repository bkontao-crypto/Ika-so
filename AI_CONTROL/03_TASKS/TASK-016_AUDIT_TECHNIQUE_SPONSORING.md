# TASK-016 — Audit technique complet du sponsoring de campagnes

Date : 2026-12-02  
Référence : branche main, lecture statique du code et des documents de suivi.  
Périmètre : sponsoring de campagnes acheté par les comptes Agence / Annonceur, distinct du boost historique d'une annonce.  
Méthode : inspection des routes, services, activateurs, moteur de commandes/paiements, écran client, migrations SQL, tests et documents métier. Aucun test n'a été exécuté pendant cet audit ; les résultats CI antérieurs sont rapportés séparément et ne valent pas nouvelle exécution.

## 1. Références métier

Le cahier des charges IKA SÔ (version 2.0, octobre 2026, §3, §4, §7 et §15) prévoit que le Superadmin gère les boosts, que chaque boost conserve l'annonce, le bénéficiaire, la formule, l'emplacement, les dates, le statut et le prix, et que la priorité promotionnelle est retirée à l'expiration. Les annonces sponsorisées doivent être identifiées. Les tests obligatoires incluent les boosts, les expirations et les accès API non autorisés.

Le Business Model & Cahier des charges complet (26 octobre 2026, §14 et §15) recommande de tester la mise en avant après les premiers résultats utiles, de limiter et mesurer les campagnes payantes et d'arrêter celles qui ne génèrent pas de contacts utiles. Cette recommandation doit guider la mesure produit : une impression ne doit pas être présentée comme un contact ou une transaction.

Les décisions TASK-016 ajoutent :
- une campagne possède un seul emplacement principal : HOMEPAGE, CITY, NEIGHBORHOOD, CATEGORY ou RECOMMENDATIONS ;
- durées 3, 7, 15 ou 30 jours ; prix initiaux indicatifs 1 000, 2 000, 3 500 et 5 000 FCFA, modifiables par le Superadmin ;
- commande et paiement confirmés avant l'examen Superadmin ;
- la campagne reste DRAFT après paiement ; la durée démarre à l'approbation ;
- rotation par impressions croissantes, puis dernière diffusion la plus ancienne, puis identifiant stable ;
- maximum trois campagnes payantes renvoyées par réponse ; seules les campagnes renvoyées sont comptées ;
- une campagne CITY peut aussi être éligible sur une page de quartier de cette ville ;
- les produits restent inactifs par défaut.

## 2. Cartographie du parcours technique

| Étape | Code observé | Comportement |
|---|---|---|
| Catalogue | migration 113, Monetization Manager, orders.available | Quatre produits SPONSOR_CAMPAIGN_* ; module SPONSORED ; catégories AGENCY et ADVERTISER ; pays ML / devise XOF ; produits initialement inactifs. |
| Création | POST /api/me/campaigns ; createCampaign | Vérifie le compte Agence/Annonceur, le placement, les champs de ciblage et l'appartenance d'une annonce liée. Crée une campagne SPONSORED en DRAFT. |
| Commande | POST /api/me/campaigns/:id/sponsorship-order ; createSponsorshipOrder ; orders.createOrder | Vérifie propriétaire, type, statut DRAFT, durée autorisée, absence de commande en cours, produit actif et contrôle commercial complet. Le prix vient du catalogue serveur. |
| Paiement | POST /api/orders/:id/pay ; orders.pay | Recontrôle le produit, le module, le pays, les catégories et la validité de la cible avant de démarrer le paiement. |
| Confirmation | payments.setOrderHooks → orders.onPaid → activateIfPossible → activateur SPONSORED | Vérifie montant/devise ; rattache l'identifiant de commande à la campagne dans la transaction du paiement confirmé. La campagne reste DRAFT. |
| Approbation | POST /api/staff/owner/campaigns/:id/status ; stats.setCampaignStatus | Permission owner.stats ; à l'activation initiale d'une campagne payée, lit la durée figée dans les lignes de commande et fixe starts_at / ends_at à partir de l'approbation. |
| Diffusion | GET /api/campaigns/sponsored ; stats.publicSponsored | Sélectionne au plus trois campagnes payées éligibles pour le contexte, incrémente impressions_count et last_shown_at dans une transaction, puis ajoute éventuellement les anciennes campagnes manuelles sur l'accueil. |
| Remboursement | orders.onRefunded → activateur SPONSORED.deactivate | Une campagne payée liée à la commande remboursée passe à ENDED ; elle cesse d'être diffusée. |

Le boost historique SPONSORED d'une annonce reste un autre effet métier : il prolonge ika_listings.featured_until. Le nouveau sponsoring de campagne lie la commande à ika_campaigns.sponsorship_order_id et ne doit pas être confondu avec ce boost. Le code de l'activateur distingue les produits SPONSOR_CAMPAIGN_* du boost d'annonce.

## 3. Contrôles et points solides confirmés

- Les produits de sponsoring sont créés inactifs par la migration 113.
- La politique de monétisation est fermée par défaut : activation générale, module SPONSORED, catégorie autorisée, pays ML, produit actif, devise XOF, tarif et conditions sont contrôlés par le serveur.
- Les prix, durées, devise et conditions sont issus du catalogue et figés dans la commande ; le navigateur ne fournit pas le montant.
- La création d'une campagne et d'une commande vérifie le propriétaire de la campagne ; l'activateur vérifie de nouveau le propriétaire et le statut DRAFT.
- Une seule commande PENDING ou PAYMENT_INITIATED par campagne est protégée par un index unique partiel ; le service transforme la violation d'unicité en conflit métier.
- Le paiement confirmé déclenche l'activation technique dans la transaction du paiement ; la campagne n'est pas rendue publique avant l'approbation Superadmin.
- La durée est calculée depuis les lignes de commande, et non depuis une valeur fournie par le navigateur.
- La requête publique filtre les campagnes selon le placement, le contexte, la période et la visibilité de l'annonce liée.
- La rotation trie par impressions croissantes, dernière diffusion la plus ancienne (NULL en premier), puis identifiant ; sélection, verrouillage et incrément sont effectués dans une transaction.
- Les anciennes campagnes manuelles restent séparées de la rotation des campagnes payantes et ne sont ajoutées qu'à l'accueil.
- Le remboursement confirmé termine la campagne liée à la commande.
- Le rollback 113 refuse de s'exécuter si des commandes, campagnes, impressions, souscriptions ou personnalisations TASK-016 existent ; il protège donc les données au lieu de supprimer aveuglément l'historique.

Aucun contournement direct de paiement ou de contrôle d'accès n'a été démontré par cette lecture statique.

## 4. Écarts et risques constatés

### S-01 — Interface client incomplète pour le format visuel + lien
**Priorité : élevée — écart fonctionnel visible.**

Le service createCampaign accepte deux formats :
1. une annonce publiée appartenant au compte ;
2. un visuel stocké sur le site et un lien interne ou HTTPS.

Cependant, l'écran public/js/pages/formules.js ne présente que le sélecteur d'annonce publiée. Le bouton de création est désactivé lorsqu'il n'existe aucune annonce publiée. Aucun champ de visuel, de lien externe ou de téléversement n'est proposé. Le parcours visuel + lien est donc accessible au niveau service, mais pas dans l'interface client actuelle.

**Action recommandée :** compléter l'interface et le flux sécurisé de téléversement (validation MIME réelle, taille, dimensions, stockage contrôlé, nom non prévisible, nettoyage et autorisation) ou décider formellement que la V1 ne prend en charge que les annonces liées et retirer/masquer l'option API non accessible.

### S-02 — Une annonce expirée peut être commandée puis ne jamais être diffusée
**Priorité : élevée — risque de facturation sans prestation.**

Dans createCampaign, l'annonce liée est vérifiée par owner_id, status=PUBLISHED et visibility différent de HIDDEN, mais la requête ne contrôle pas expires_at. L'activateur de commande vérifie la campagne et la présence de listing_id, sans revalider la date d'expiration de l'annonce. À l'inverse, publicSponsored exige que l'annonce liée soit publiée, visible et non expirée.

Il existe donc un intervalle possible entre la création/commande et la diffusion : une annonce expirée peut être acceptée côté campagne et paiement, puis filtrée par le service public. Le client peut payer sans que la campagne soit effectivement servie.

**Action recommandée :** contrôler expires_at > now() à la création, à la création de commande et juste avant le paiement ; revalider dans l'activateur. En cas d'expiration ou de masquage après approbation, définir une règle métier explicite : mise en pause avec arrêt du temps, remplacement par une autre annonce du même propriétaire, ou procédure de compensation/remboursement. Ne pas choisir automatiquement une compensation sans décision du propriétaire.

### S-03 — Le temps payé continue lorsque l'annonce liée devient invisible
**Priorité : élevée — risque de perte de valeur pour le client.**

La diffusion publique exclut une campagne dont l'annonce liée est expirée, masquée ou non publiée. Aucune suspension automatique de la campagne ni aucun gel de ends_at n'a été trouvé dans le parcours inspecté. La période contractuelle continue donc à s'écouler alors que la campagne ne peut plus être renvoyée.

**Action recommandée :** définir et tester le comportement attendu lors d'une annonce expirée, masquée, supprimée ou suspendue. Prévoir un événement audité et une notification au propriétaire de campagne.

### S-04 — L'endpoint public peut fausser la rotation par requêtes répétées
**Priorité : moyenne à élevée — intégrité des métriques et résistance à l'abus.**

GET /api/campaigns/sponsored est public, sans compte, et la route ne montre pas de limitation de fréquence. Chaque réponse sélectionne jusqu'à trois campagnes et incrémente immédiatement leurs impressions. Une répétition automatisée ou des rechargements fréquents peuvent donc augmenter les compteurs et modifier l'ordre de rotation sans qu'une exposition humaine réelle ait eu lieu.

Le compteur mesure actuellement des campagnes renvoyées par l'API, pas des impressions visibles confirmées par le navigateur. Cette distinction doit être conservée dans les libellés analytiques.

**Action recommandée :** choisir une définition d'impression (réponse API ou visibilité effective), puis ajouter une protection proportionnée : limitation de fréquence, déduplication par session/fenêtre de temps ou événement d'impression idempotent. Éviter de compter deux fois le même affichage. Tester aussi les appels concurrents ; SKIP LOCKED peut volontairement renvoyer moins de trois campagnes lorsqu'une autre transaction verrouille les lignes candidates.

### S-05 — Les dates d'une campagne payée étaient modifiables par l'administration — corrigé
**Priorité : moyenne — intégrité contractuelle.**

stats.updateCampaign utilise campaignFieldsWith, qui accepte startsAt et endsAt, puis met à jour ces colonnes. Aucun garde-fou spécifique aux campagnes avec sponsorship_order_id n'empêche de modifier la période achetée après paiement. Un administrateur habilité peut donc raccourcir ou allonger la diffusion au-delà de la durée issue de la commande.

**Correction intégrée par la PR n°113 :** `stats.updateCampaign` verrouille désormais la ligne en transaction et refuse toute modification de `starts_at` / `ends_at` pour une campagne payée. La durée contractuelle est ajustée uniquement par le cycle Pause/Reprendre. La CI du HEAD `fbcae40757b3d849ee80808813207236d205e3eb` est réussie (workflow 46800331181). Migration 115 non exécutée en production.

### S-06 — Pause et reprise : règle propriétaire confirmée et correction intégrée
**Priorité : élevée avant toute diffusion commerciale.**

Après la première approbation, starts_at et ends_at sont renseignés. Avant correction, une reprise depuis PAUSED remettait le statut ACTIVE sans décaler ends_at : le temps payé continuait donc à courir pendant la pause.

**Décision du propriétaire du 2 décembre 2026 : option B.** Le temps contractuel doit être gelé pendant la pause ; à la reprise, la durée exacte de pause est ajoutée à ends_at.

**Correction intégrée dans `main` par la PR n°113** (commit de fusion `22247ae2a438989dc93d66c4ae1d2386c26f370d`) :
- enregistrement de pause_started_at à la mise en pause ;
- prolongation transactionnelle de ends_at à la reprise ;
- cumul des durées dans paused_duration_ms ;
- dates contractuelles protégées contre l'édition administrative générique ;
- traitement explicite des campagnes déjà en pause avant migration sans horodatage connu : reprise bloquée pour revue Superadmin, sans inventer une date historique.

La CI GitHub Actions du HEAD `fbcae40757b3d849ee80808813207236d205e3eb` est réussie (workflow 46800331181, job 143184812309) : `npm ci`, `npm run stamp-sw:check` et `npm test`. La migration additive 115 n'a pas été exécutée en production. Les anciennes campagnes déjà PAUSED sans horodatage restent à examiner manuellement.

### S-07 — Campagne échue : statut administratif potentiellement toujours ACTIVE
**Priorité : moyenne — cohérence opérationnelle.**

La requête publique exclut correctement ends_at <= now(), mais aucun traitement automatique d'expiration des campagnes n'a été identifié dans le service inspecté. Le statut stocké peut donc rester ACTIVE après la fin de la période, même si la campagne n'est plus diffusée. Le tableau marketing peut alors continuer à la présenter comme ACTIVE.

**Action recommandée :** ajouter un traitement rejouable qui marque ENDED les campagnes payantes arrivées à échéance, avec événement/audit, ou calculer un statut effectif distinct du statut stocké. Tester les limites exactes de date.

### S-08 — Couverture d'intégration sponsoring insuffisante
**Priorité : élevée avant ouverture commerciale.**

Le test test/agency-subscriptions-service-pg.test.js couvre un scénario positif HOMEPAGE avec quatre campagnes, achat 7 jours, paiement simulé, activation de l'activateur, approbation Superadmin et deux appels de rotation. Dans ce scénario, le test passe manuellement la commande à PAID, appelle directement l'activateur puis passe à ACTIVATED ; il ne reproduit donc pas le parcours HTTP complet du fournisseur et du webhook signé pour un produit SPONSOR_CAMPAIGN_*.

Les placements CITY, NEIGHBORHOOD, CATEGORY et RECOMMENDATIONS ne sont pas démontrés par ce scénario. Les cas d'annonce expirée/masquée, pause/reprise, modification de dates, remboursement, commandes concurrentes et abus de l'endpoint public ne sont pas couverts par ce test.

**Action recommandée :** ajouter des tests PostgreSQL/HTTP ciblés, notamment :
- webhook signé valide, invalide, rejoué et montant/devise incorrects ;
- campagne payée mais non approuvée, puis approuvée ;
- refus de campagne appartenant à un autre compte ;
- annonce liée expirée, masquée, retirée ou expirant entre commande et paiement ;
- tests de chaque placement et de la règle CITY → NEIGHBORHOOD ;
- limite de trois campagnes et rotation sous concurrence ;
- double clic / commandes concurrentes sur une même campagne ;
- pause, reprise, échéance exacte et remboursement ;
- permission Superadmin absente et compte client non autorisé.



### S-09 — Évolution du périmètre de paiement à formaliser dans les documents de référence
**Priorité : moyenne — cohérence du cahier des charges et du lancement.**

Le cahier des charges IKA SÔ, version 2.0 d'octobre 2026 (§2 et §7), indique pour la V1 l'absence de paiement en ligne et prévoit l'enregistrement manuel des règlements externes. Le périmètre TASK-016 ultérieur introduit au contraire des commandes de sponsoring réglées par le moteur de paiement en ligne existant. Le Business Model recommande par ailleurs de tester la mise en avant après les premiers résultats utiles et de limiter les campagnes payantes qui ne génèrent pas de contacts utiles.

Il s'agit d'une évolution de périmètre, pas d'une anomalie technique en soi. Les documents canoniques doivent toutefois indiquer clairement que TASK-016 constitue une décision ultérieure qui modifie la règle de paiement initiale, et préciser les conditions de lancement commercial.

**Action recommandée :** faire valider explicitement la stratégie de lancement : paiement en ligne dès l'ouverture, paiement manuel provisoire, ou pilote limité après preuve de contacts utiles. Mettre ensuite à jour la version active du cahier des charges et les conditions commerciales ; ne pas déduire cette décision de la seule présence du code.

## 5. Revue SQL et données

Migration 113 :
- ajoute les quatre produits de sponsoring dans ika_commercial_products, tous inactifs, module SPONSORED, catégories AGENCY et ADVERTISER, pays ML, devise XOF ;
- ajoute sponsored_placement avec CHECK des cinq valeurs autorisées, ainsi que les champs de ciblage, sponsorship_order_id, impressions_count et last_shown_at ;
- impose les champs ville pour CITY, ville + quartier pour NEIGHBORHOOD, catégorie pour CATEGORY ;
- ajoute un index unique sur sponsorship_order_id non nul ;
- ajoute un index de rotation partiel sur les campagnes SPONSORED actives liées à une commande ;
- ajoute un index unique partiel empêchant plusieurs commandes PENDING/PAYMENT_INITIATED pour la même cible campagne.

Points à renforcer :
- l'intégrité du statut de commande associé à sponsorship_order_id repose sur le parcours service/activateur, pas sur une contrainte SQL ;
- sponsorship_order_id est ON DELETE SET NULL : une suppression de commande ferait perdre le lien payé et la campagne ne répondrait plus au filtre des campagnes payantes ; préférer une conservation stricte des commandes financières ou une référence restrictive ;
- le compteur agrégé n'enregistre pas le détail des événements d'impression, donc il ne permet ni déduplication précise ni audit par campagne/session ;
- le CHECK de contexte ne remplace pas la validation métier de l'annonce, de son propriétaire et de sa date d'expiration.

Le rollback 113 est volontairement bloqué en présence de données ou de configuration TASK-016. Ne pas l'exécuter sur une base réelle dans le cadre de cet audit.

## 6. Résultat par domaine

| Domaine | État de l'audit |
|---|---|
| Catalogue / tarifs / produits inactifs | Cohérent dans le code et la migration |
| Catégories / pays / module / contrôle serveur | Contrôles présents ; production non inspectée |
| Création et propriété de campagne | Contrôles présents ; expiration de l'annonce manquante |
| Commande / paiement / activation | Parcours serveur branché ; test fournisseur spécifique incomplet |
| Approbation Superadmin | Présente ; durée calculée depuis la commande |
| Placements et ciblage | Implémentation présente ; couverture de tests partielle |
| Rotation / impressions | Tri et incrément transactionnels ; protection contre abus à renforcer |
| Pause / reprise / dates | Correction option B intégrée et CI réussie ; migration 115 non exécutée en production ; anciennes pauses sans horodatage à examiner |
| Remboursement | Activateur de désactivation présent ; test campagne dédié à ajouter |
| Interface client | Campagne liée à une annonce uniquement ; visuel + lien non accessible dans l'écran |
| SQL / rollback | Migration additive et rollback protégé présents |
| Production / activation / déploiement | Non vérifiés et non modifiés |

## 7. Plan de correction recommandé

1. Traiter la règle de pause/reprise comme intégrée (option B) ; obtenir séparément la décision métier sur les annonces liées devenues invisibles.
2. Corriger la validation d'annonce expirée et sécuriser la période payée contre les modifications involontaires.
3. Compléter l'interface visuel + lien, si cette option est maintenue dans le périmètre V1.
4. Protéger le compteur d'impressions contre les répétitions et définir exactement ce qu'est une impression.
5. Ajouter expiration automatique et tests de tous les placements.
6. Ajouter le parcours HTTP/webhook signé et les tests négatifs de paiement, propriété, remboursement et concurrence.
7. Effectuer une recette sur base jetable puis navigateur Android et bureau.
8. Présenter les preuves au propriétaire avant toute demande distincte de fusion, migration réelle, activation commerciale ou déploiement.

## 8. Limites et garde-fous de cet audit

- Lecture statique du code et des tests ; aucun test n'a été exécuté pendant cette session.
- Les résultats CI consignés dans le suivi TASK-016 ne sont pas une nouvelle exécution de tests pendant cet audit.
- Aucun appel à l'API de production, aucune requête sur la base réelle, aucune vérification de secrets ou de configuration Render/Neon.
- Aucune migration exécutée, aucun interrupteur ou produit activé, aucune modification de code métier, aucun déploiement.
- Les constats ci-dessus sont des écarts de code ou de couverture à traiter ; ils ne prouvent pas qu'une campagne réelle est actuellement facturée ou diffusée en production.
