# TASK-035 — Architecture détaillée des interfaces unifiées IKA SÔ

- Date : 9 décembre 2026.
- Dépôt : bkontao-crypto/Ika-so.
- Référence du dépôt : main, commit ff096a01d673b2aab4773f452115dbf9b1a4ddee.
- Base métier : rapport TASK-034 validé par le propriétaire le 09/12/2026 ; Ordonnances consolidées v1.0 ; Directive impériale et règles AI_CONTROL.
- Décisions confirmées : ambition complète ; méthode progressive ; organisation des interfaces unifiée par domaine métier.
- Nature : conception fonctionnelle et technique issue d'une lecture statique du code et des documents du dépôt.
- Statut : architecture documentaire achevée et validée par le propriétaire le 09/12/2026 ; PR #219 fusionnée dans main à 18:39:14 UTC (commit 3faab63a6498f4059dbb956ade9a6a1b8cce95c9).
- Livraison : branche dédiée ; PR #219 fusionnée. Le Lot 1 (TASK-036) est fusionné dans main via PR #220. Le Lot 2 est explicitement autorisé et suivi sous TASK-037 ; les lots 3 à 7 restent non autorisés.

## 1. Décision et objectif

Le propriétaire a validé le rapport TASK-034 et demandé l'exécution de TASK-035. La présente architecture constitue la référence de conception pour organiser les interfaces IKA SÔ autour d'une seule entrée officielle par domaine et d'une seule commande d'écriture officielle par fonction.

Le but n'est pas de supprimer les écrans métier utiles ni de fusionner des tables simplement parce qu'elles affichent des informations similaires. Il s'agit de supprimer les parcours concurrents, de clarifier la navigation, de réutiliser les services existants et de conserver les contrôles d'accès côté serveur.

L'architecture cible repose sur cinq règles :

1. Une interface officielle de modification par réglage ou action métier.
2. Les centres transversaux peuvent présenter des résumés et des liens, mais ne deviennent pas des interfaces d'écriture parallèles.
3. Les files unifiées regroupent l'expérience utilisateur ; chaque décision continue d'appeler le service métier propriétaire de la donnée.
4. Une similitude d'affichage ne justifie jamais la fusion de données de nature différente.
5. Les routes historiques utiles restent compatibles ; les routes obsolètes ne sont pas réactivées sans preuve d'usage et décision documentée.

## 2. Périmètre observé et preuves

### 2.1 Sources de code examinées

| Élément | Responsabilité observée | Référence |
|---|---|---|
| public/js/owner/main.js | Coquille Owner Control Center, menu NAV, vues, alias et filtrage du menu | SHA 9ccd653 |
| public/js/owner/v-modules.js | Vues annonces, agences, confiance, réclamations, paiements, demandes, règles et paramètres | SHA da7a289 |
| public/js/owner/v-customize.js | Personnalisation à onglets et chargement des sources de configuration | SHA 09b8f59 |
| public/js/owner/v-activations.js | Centre des activations, états, commandes centrales et renvois vers les écrans métier | SHA dfc4cd9 |
| public/js/owner/v-activity.js | Vue activité/audit et traçage | SHA c2d3c41 |
| public/js/pages/mon-profil.js | Interface active du profil et des préférences personnelles | Main, commit de référence |
| public/js/pages/compte-unifie.js | Page de compte non montée par le routeur public | Main, commit de référence |
| server/routes/index.js | Routes, contrôles Owner, permissions et services appelés | SHA d0c4a7e |
| server/services/requests-hub.js | Synthèse des demandes avec filtrage par module | SHA 3351edaf |
| server/services/activations.js | Registre et moteur d'état des activations | SHA 464d191 |
| server/services/site-header.js | Logo public, en-tête, menu, pied de page et disposition de l'accueil | SHA 30530bc |
| server/services/homepage-settings.js | Configuration de contenu de la page d'accueil | SHA 7e764cb |
| server/services/superadmin-settings.js | Réglages Superadmin clé/valeur | SHA 0fabb25 |
| server/services/analytics.js | Consentement analytique et événements | SHA f240a60 |

### 2.2 Architecture actuellement présente

Le Owner Control Center utilise un shell commun dans public/js/owner/main.js. Le menu est défini par NAV, les écrans par VIEWS, et les accès affichés par MODULE_OF et access. La navigation est déjà groupée et repliable ; la palette Ctrl+K permet de rechercher un module ou de tracer un compte/une annonce.

Les écrans sont construits à partir de composants partagés et de la fabrique page() dans v-modules.js. La personnalisation est un écran unique à onglets dans v-customize.js. Les routes d'alias settings, homepage et seo renvoient déjà vers cet écran.

Le routeur serveur est centralisé dans server/routes/index.js. Il utilise notamment requireOwnerGate, requireOwnerModule et requireTrustAccess. Le menu frontend ne constitue pas une frontière de sécurité : chaque endpoint et chaque service doit conserver son contrôle serveur.

Le hub /staff/requests-hub est actuellement une synthèse des demandes en attente. Il ne remplace pas les écrans de traitement : il renvoie vers le module concerné. Le service requests-hub filtre les sections selon les délégations disponibles. La cible proposée ci-dessous fait évoluer l'expérience de file de travail sans déplacer la propriété des décisions métier.

## 3. Architecture cible de navigation

### 3.1 Groupes de navigation proposés

La navigation cible doit présenter les groupes suivants. Il s'agit d'une organisation fonctionnelle cible, pas d'une affirmation que tous les déplacements sont déjà implémentés.

| Groupe cible | Entrées principales | Finalité |
|---|---|---|
| 1. Pilotage | Vue générale, Observatoire, Activité & audit, Statistiques, Graphiques, Régions, Rapports | Comprendre l'état du site et ses évolutions |
| 2. Comptes & équipe | Utilisateurs, Agences & annonceurs, Permissions du personnel, Délégations | Gérer les comptes et les habilitations |
| 3. Demandes & modération | File de traitement, Annonces, Signalements & réclamations, Découvrir | Traiter les éléments soumis à examen |
| 4. Confiance & vérifications | Justificatifs, Badge Étoile, Liste noire, Alertes de confiance | Vérifier les preuves et traiter les événements de confiance |
| 5. Commerce & finances | Monétisation, Catalogue, Formules agences, Commandes, Paiements, Premium, Journal financier, Répartition, Portefeuilles, Retraits, Apporteurs, Facturation notifications | Piloter les offres et les opérations économiques |
| 6. Clients & croissance | CRM, Contacts & visites, Marketing, Campagnes, Newsletters, WhatsApp | Développer la relation client et les communications |
| 7. Site & contenu | Identité, Apparence, Services et consentement, Accueil, En-tête, Sections, Pied de page, SEO, Pages légales, Conditions, Quartiers, Langues, Catégories, Redirections, Activations | Configurer le site et ses référentiels |
| 8. Système & sécurité | Surveillance, Santé, MFA administratif, Sauvegardes, Journal des connexions | Superviser le fonctionnement technique et les protections |

### 3.2 Principes de navigation

- Un seul item de menu par destination fonctionnelle canonique.
- Les onglets de Personnalisation restent dans Personnalisation ; ils ne deviennent pas des entrées de menu concurrentes.
- Les routes d'alias restent utilisables pour les liens existants, mais ne sont pas répétées dans le menu.
- La recherche Ctrl+K doit proposer les destinations canoniques, pas plusieurs alias vers le même écran.
- Les libellés doivent différencier les concepts proches : « Alertes programmées » et « Alertes de confiance » ; « Nom de marque » et « Titre SEO » ; « Journal des connexions » et « Journal d'audit ».
- Sur mobile, le menu doit rester utilisable comme tiroir ; les tableaux doivent passer en cartes ou en présentation défilable sans masquer les actions.
- Les compteurs de navigation sont des résumés calculés à partir des données réelles et des permissions de l'utilisateur ; aucune valeur fictive n'est admise.

## 4. Architecture détaillée par domaine

### 4.1 Pilotage et journaux

**Interface canonique proposée :** Vue générale et Activité & audit.

- Vue générale : synthèse des indicateurs disponibles, alertes et accès rapides.
- Observatoire : vue de supervision transversale ; lecture seule sauf action expressément documentée.
- Activité & audit : une vue avec filtres et presets ; le preset audit ne doit pas produire une seconde interface.
- Traçage : ouverture d'un dossier de compte ou d'annonce depuis la palette et les événements.
- Journal des connexions : conserve sa finalité distincte de l'audit des actions sensibles.

**Routes existantes :** #/overview, #/observatory, #/activity, #/audit, #/trace/...

**API existantes :** /staff/owner/activity, /staff/owner/activity/catalog, /staff/owner/activity/summary, /staff/owner/activity/connections, /staff/owner/activity/trace, /staff/owner/activity/export.csv et /staff/owner/activity/export.pdf ; /staff/owner/security-log.

**Services et données :** owner-center, stats et journaux ; tables notamment ika_audit, ika_sessions, ika_security_log, ika_analytics_events et agrégats analytiques selon le type de vue.

**Décision :** activity et audit restent deux liens profonds compatibles mais ouvrent le même écran et les mêmes composants avec un filtre initial différent. Le journal de connexions n'est pas fusionné avec l'audit des actions sensibles.

### 4.2 Comptes, équipes et permissions

**Interface canonique :** #/users avec fiche détaillée de compte ; #/permissions et #/delegations pour l'administration des accès.

**Fonctions :**
- Annuaire et filtres de comptes.
- Fiche détaillée d'un compte.
- Historique des actions pertinentes.
- Statut, sanctions et restrictions selon les droits attribués.
- Permissions nominatives et délégations de modules.

**API existantes :** /staff/owner/users, /staff/owner/users/:id/analysis, /staff/permissions, /staff/permissions/grant, /staff/permissions/revoke, /staff/owner/access, /staff/owner/delegations et /staff/owner/delegations/revoke.

**Services et données :** accounts, user-center et owner-delegations ; notamment ika_users, ika_profiles, ika_owner_delegations et ika_audit.

**Règle :** la déclaration d'un type de compte ou d'un rôle d'affichage n'accorde jamais un rôle de sécurité ni une permission. L'accès ADMIN reste limité aux modules explicitement délégués et aux permissions effectives du service.

### 4.3 File centrale des demandes

**Interface canonique cible :** #/requests.

Elle doit devenir une véritable file de travail filtrable, avec catégories et filtres de statut, ancienneté, priorité et module. Elle doit afficher uniquement les dossiers accessibles à l'agent connecté.

Catégories à regrouper dans cette file :
- Demandes annonceur/agence.
- Annonces en attente de modération.
- Demandes de mise à la une.
- Demandes Premium.
- À terme, les dossiers de traitement transversaux explicitement autorisés.

**Comportement attendu :**
1. Liste paginée et filtrable.
2. Résumé de chaque dossier, date de réception et délai.
3. Ouverture d'un panneau de détail sans quitter inutilement la file.
4. Historique et pièces visibles uniquement aux rôles habilités.
5. Actions métier propres à chaque type de dossier.
6. Rafraîchissement de la ligne et des compteurs après confirmation serveur.
7. Message d'erreur explicite si le droit est absent ou si le dossier a changé depuis son chargement.

**API existante :** GET /staff/requests-hub fournit actuellement une synthèse ; les actions restent sur leurs endpoints métier.

**Contrats métier à conserver :**
- Annonceur : GET /staff/advertiser-applications, GET /staff/advertiser-applications/:id/documents/:documentId, POST /staff/advertiser-applications/:id/decide.
- Annonce : GET /staff/queue, POST /staff/listings/:id/decision.
- Mise à la une : GET /staff/featured-requests, POST /staff/featured-requests/:id/decision.
- Premium : GET /staff/premium-requests, POST /staff/premium-requests/:id/steps/:step, POST /staff/premium-requests/:id/decision ; les étapes de remboursement restent séparées.

**Services et données :** requests-hub, advertiser-applications, moderation, featured-requests et premium-requests ; tables notamment ika_advertiser_applications, ika_advertiser_app_messages, ika_listings, ika_featured_requests, ika_premium_requests, ika_premium_request_steps, ika_premium_refunds et ika_premium_refund_steps.

**Règle structurante :** la file unifie la navigation et le traitement visuel, pas les règles de décision. Chaque action appelle le service propriétaire et vérifie à nouveau la permission côté serveur. Aucun endpoint générique ne doit permettre de contourner les permissions propres à un type de dossier.

### 4.4 Annonces et modération

**Interface canonique :** #/listings pour l'inventaire et les opérations d'annonces ; les annonces en attente sont ouvertes depuis la file #/requests.

- La vue Annonces conserve les annonces publiées, les détails, les actions de modération et les outils métier qui lui appartiennent.
- La file des annonces en attente ne doit plus être affichée en double dans deux écrans.
- Les signalements d'annonces sont traités dans la file officielle Signalements & réclamations.
- Les demandes de mise à la une sont traitées dans la file centrale ; l'inventaire peut afficher leur état et un lien de consultation sans dupliquer le formulaire de décision.

**API existantes :** /staff/queue, /staff/listings/:id/decision, /staff/listings/:id/feature, /staff/reports/:id/dismiss et endpoints d'export.

**Services et données :** moderation et listings ; notamment ika_listings, ika_listing_photos, ika_listing_events, ika_listing_price_history, ika_reports et ika_featured_requests.

### 4.5 Signalements et réclamations

**Interface canonique cible :** #/complaints, avec filtres « Annonces », « Personnes », « Commentaires » et statuts de dossier.

- Les signalements de personnes et d'annonces ne doivent plus être présentés en double dans les écrans Confiance et Annonces.
- Les réclamations avec affectation, commentaires internes/visibles, résolution et clôture conservent leur workflow.
- Les signalements simples peuvent être classés sans suite selon les permissions ; les actions doivent être tracées.
- Les dossiers de réclamation et les signalements automatiques ne sont pas confondus : ils peuvent être présentés dans la même expérience avec types et statuts distincts.

**API existantes :** /staff/owner/complaints, /staff/owner/complaints/:id, /staff/owner/complaints/:id/assign, /staff/owner/complaints/:id/comment, /staff/owner/complaints/:id/resolve, /staff/owner/complaints/:id/close, /staff/reports/:id/dismiss et /staff/user-reports/:id/dismiss.

**Services et données :** stats, engagement, listings et trust ; notamment ika_reports, ika_user_reports, ika_complaint_comments et les tables de commentaires/rapports associées.

### 4.6 Confiance et vérifications

**Interface canonique :** #/trust pour justificatifs, vérifications, alertes de confiance, blacklist et actions de confiance.

**Sous-domaines à garder distincts :**
- Justificatifs fonciers et documents d'agence.
- Badge Étoile et ses demandes.
- Alertes automatisées de confiance/sécurité.
- Liste noire et retrait de badge.
- Signalements de personnes ou d'annonces : lien vers la file #/complaints, sans seconde file d'écriture.

**API existantes :** /staff/trust, /staff/proofs/history, /staff/proofs/:id/file, /staff/proofs/:id/decision, /staff/blacklist, /staff/blacklist/:id/remove, /staff/star-badge-settings et /staff/star-badge-requests.

**Services et données :** trust et star-badge ; tables notamment ika_proofs, ika_blacklist, ika_alerts, ika_star_requests, ika_star_request_steps et ika_star_documents.

**Règle :** les alertes de confiance ne sont pas les alertes programmées des membres. Le contrôle d'accès aux pièces d'agence reste plus strict que l'accès à une simple liste de demandes.

### 4.7 Commerce et finances

**Navigation cible :** un seul groupe « Commerce & finances », avec des écrans séparés selon leur responsabilité.

| Sous-écran | Responsabilité | Source principale |
|---|---|---|
| Configuration de la monétisation | Autoriser les catégories, pays et modules commerciaux | monetization |
| Catalogue commercial | Produits, prix, disponibilité, correspondance avec les anciens codes | ika_commercial_products et compatibilité ika_offers |
| Formules agences | Formules, périodes, abonnements et avantages | agency-subscriptions |
| Commandes | Cycle de commande, statut et événements | ika_commercial_orders, ika_order_items, ika_order_events |
| Paiements | Encaissements, rapprochement, factures et remboursements | ika_payments, ika_invoices, ika_payment_events |
| Demandes Premium | File et décisions Premium ; entrée depuis #/requests | ika_premium_requests et étapes |
| Journal financier | Écritures append-only et origines | ika_financial_entries |
| Répartition | Règles et allocations de répartition | ika_split_rules, ika_split_allocations |
| Portefeuilles et retraits | Soldes, demandes et événements de retrait | ika_financial_entries, ika_payout_requests, ika_payout_events |
| Apporteurs | Partenaires, attributions, commissions et litiges | tables ika_referral_* |
| Facturation des notifications | Portefeuilles, prix et réservations de notification | tables ika_notification_* |

**Règle :** regrouper la navigation ne signifie pas fusionner les services ou les tables. Les décisions Premium, les remboursements, les retraits et les changements de prix conservent leurs permissions, confirmations, preuves et journaux.

**Catalogue :** ika_commercial_products est le catalogue commercial central récent. ika_offers reste un référentiel historique relié par legacy_offer_code. Aucune suppression ou migration de prix n'est autorisée sans cartographie des codes, références, commandes historiques et tests de compatibilité.

### 4.8 Paramètres du site, contenu et identité

**Interface canonique :** #/customize, avec onglets officiels.

| Onglet cible | Propriété fonctionnelle | Source actuelle observée |
|---|---|---|
| Identité & contact | Nom de marque, e-mail, téléphone, devise | ika_settings, clés platform_name/contact_* |
| Apparence & modules | Palette et modules CRM/Premium | ika_superadmin_settings, clé main |
| Services et consentement | Préférences visiteurs et pixels marketing | ika_superadmin_settings, clé consent_services |
| Page d'accueil | Hero, titre, textes et image de bannière | ika_homepage_settings.config |
| En-tête & onglets | Menu supérieur, barre mobile, thème et publication du logo | ika_settings, clé site_header et platform_logo |
| Sections de l'accueil | Ordre, visibilité, blocs et brouillons | ika_settings, clés home_layout et home_layout_draft |
| Pied de page | Présentation et liens | ika_settings, clé site_footer |
| Référencement | Titre SEO, description et mots-clés | service SEO/stats et réglages associés |
| Logo | Source officielle unique du logo | platform_logo, propriété cible du service site-header |
| Pages légales | CGU, confidentialité, mentions | service de réglages légaux existant |
| Sécurité | État du journal des connexions | ika_settings, clé security_log_enabled |

**Propriété du logo :** le logo est une donnée unique, actuellement écrite par deux parcours. La cible retient site-header comme propriétaire de l'upload et de la publication, car ce service gère déjà l'import en attente, la validation du média, la publication dans platform_logo et l'audit. L'écran Logo devient l'unique éditeur. L'onglet En-tête peut afficher un aperçu et un lien vers cet éditeur, mais ne conserve pas un second formulaire d'écriture. L'ancien endpoint /staff/owner/logo doit être conservé temporairement pour compatibilité, puis déléguer à la même logique ou devenir lecture seule après inventaire de ses consommateurs.

**Accueil :** le contenu du hero et la structure des sections restent deux responsabilités. homepage-settings est la source canonique des champs du hero ; site-header possède home_layout, ses brouillons, le menu et le pied de page. Les valeurs de repli du client doivent être alignées sur le serveur dans une tâche de code ultérieure.

**Marque et SEO :** platform_name désigne l'identité de marque ; seo_title désigne le titre de référencement. Les deux champs restent distincts et sont libellés clairement.

### 4.9 Activations et conditions

**Interface canonique :** #/activations pour l'état des capacités ; écrans métier officiels pour les réglages non centralisés.

- Quatre commandes restent centralisées selon TASK-033 : Commentaires, Avis, Messagerie et Collecte d'audience.
- Les autres capacités sont présentées en lecture seule avec état, prérequis, dépendances et lien vers l'écran officiel.
- #/rules reste la configuration des conditions et exceptions.
- #/customize?tab=appearance reste la configuration CRM/Premium.
- #/customize?tab=services reste la configuration consentement/services.
- #/customize?tab=security reste le réglage du journal des connexions.
- #/payment-settings est l'écran de réglage du paiement en ligne.
- #/star-settings est l'écran de réglage du Badge Étoile.

Les liens erronés vers #/payments et #/trust présents dans la fiche d'instruction des activations sont corrigés dans cette livraison documentaire.

Les états « prêt », « actif non vérifié », « configuration requise », « bloqué par une dépendance », « désactivé » et « erreur » conservent le vocabulaire de TASK-033. Aucun secret ne doit être renvoyé au navigateur.

### 4.10 Profil et préférences personnelles

**Interface canonique :** route publique /profil, fichier mon-profil.js.

- Un seul écran actif porte les préférences de compte.
- Les préférences de notification utilisent le parcours actif existant.
- Le consentement analytique possède un seul contrôle utilisateur visible.
- Le MFA personnel reste dans la zone sécurité du profil.
- Le MFA administratif reste dans #/mfa.
- Les préférences publiques du profil, l'affichage du téléphone/WhatsApp, les abonnements, l'équipe, les justificatifs et l'export de données conservent leurs responsabilités.

**API existantes :** /me/analytics-consent, /me/notify-prefs, /me/public-profile, /me/proofs, /me/follow-settings et les routes MFA correspondantes.

**Données :** ika_analytics_consent, ika_profiles, ika_proofs et les tables de notification/abonnement concernées.

**Page orpheline :** compte-unifie.js n'est pas montée par le routeur public ; elle ne doit pas être réactivée comme deuxième page de compte. Son code mort sera traité seulement dans une tâche de développement autorisée.

## 5. Matrice des 27 constats TASK-034

| ID | État TASK-034 | Destination canonique | Décision de consolidation |
|---|---|---|---|
| A.1 Logo | Confirmé | Personnalisation > Logo | Un seul éditeur ; site-header propriétaire cible ; ancien endpoint compatible sans écriture concurrente. |
| A.2 CRM/Premium | Partiellement résolu | Personnalisation > Apparence & modules | Activation center en lecture seule ; une écriture officielle et contrôlée serveur. |
| A.3 Conditions | Partiellement résolu | #/rules | Une seule configuration officielle ; vérifier l'API générique côté serveur lors du développement. |
| A.4 Paiement en ligne | Doublon UI résolu, lien erroné | #/payment-settings | Corriger la fiche d'instruction ; ne pas envoyer vers l'écran de transactions #/payments. |
| A.5 Badge Étoile | Doublon UI résolu, lien erroné | #/star-settings | Corriger la fiche d'instruction ; ne pas envoyer vers Confiance #/trust. |
| A.6 Journal de connexions | Partiellement résolu | Personnalisation > Sécurité | Conserver ce réglage distinct de l'audit des actions. |
| A.7 Services/consentement | Partiellement résolu | Personnalisation > Services | Un seul éditeur ; centre des activations en lecture seule. |
| A.8 Consentement analytique | Confirmé | /profil | Un seul contrôle utilisateur ; une seule écriture PUT /me/analytics-consent. |
| A.9 Notifications | Doublon dans code orphelin | /profil | Garder la page active ; ne pas réactiver compte-unifie.js. |
| A.10 MFA | Faux positif partiel | /profil et #/mfa | Garder séparés MFA personnel et politique MFA administrative. |
| B.11 Demandes Premium | Doublon d'affichage confirmé | #/requests, filtre Premium | Retirer le panneau concurrent de Paiements ; garder le service Premium et ses actions. |
| B.12 Mise à la une | Doublon d'affichage confirmé | #/requests, filtre Mise à la une | Retirer le panneau concurrent de la vue Annonces ; conserver featured-requests. |
| B.13 Candidatures annonceur | Doublon d'affichage confirmé | #/requests, filtre Annonceurs | Une file ; garder l'annuaire agences distinct des candidatures en attente. |
| B.14 Annonces à valider | Doublon d'affichage confirmé | #/requests, filtre Annonces | Une file d'approbation ; l'inventaire Annonces ne duplique pas les demandes en attente. |
| B.15 Alertes | Pas un doublon de données | Alertes programmées et Confiance | Libellés distincts ; ne jamais fusionner ika_saved_searches et ika_alerts. |
| B.16 Signalements personnes | Doublon confirmé | #/complaints, filtre Personnes | Une file de traitement ; conserver les permissions moderation et l'historique. |
| B.17 Signalements annonces | Doublon confirmé | #/complaints, filtre Annonces | Une file de traitement ; ne pas réafficher le même signalement dans Annonces. |
| B.18 Catalogues/offres | À réconcilier | Commerce > Catalogue | ika_commercial_products central ; ika_offers conservé comme pont hérité jusqu'à migration approuvée. |
| B.19 Économie/catalogue/paiements | Regroupement UX recommandé | Commerce & finances | Un seul groupe de navigation, sous-écrans et services séparés. |
| B.20 Activité/audit | Alias d'une même vue | #/activity | Une vue avec filtres/presets ; alias #/audit conservé ; journal connexions distinct. |
| B.21 Personnalisation/alias | Alias intentionnels | #/customize | Une entrée de menu ; settings/homepage/seo restent des liens profonds vers les onglets. |
| C.22 Défauts accueil | Confirmé | Personnalisation > Page d'accueil | homepage-settings serveur canonique ; fallback client aligné dans un lot de code. |
| C.23 Accueil/layout | Chevauchement à cartographier | Onglets Page d'accueil et Sections | Séparer hero/contenu de la structure, ordre et visibilité des sections. |
| C.24 Nom site/titre SEO | Distinction métier | Identité et Référencement | Garder les champs distincts ; libellés « Nom de marque » et « Titre SEO ». |
| D.25 compte-unifie.js | Page orpheline | /profil | Ne pas réactiver ; traiter le code mort dans un lot autorisé. |
| D.26 profil-legacy | Route absente | /profil | Aucun lien vers cette route ; redirection seulement après vérification des consommateurs. |
| D.27 aide | Route absente | À arbitrer | Ne pas inventer de destination ; inventorier les liens et choisir une page d'aide réelle avant correction. |

### 5.1 Lectures répétées

Les lectures répétées de /me/center/access, /me/listings, /listings/:id, /me/proofs, /offers, /me/favorites, /me/advertiser-applications, /me/payments et /advertisers/:id ne sont pas des doublons de données. Une couche de lecture partagée pourra être étudiée après les lots d'interface, mais seulement avec :
- cache privé par compte et rôle ;
- invalidation après toute écriture ;
- séparation stricte des réponses personnelles ;
- absence de cache partagé pour les pièces et données sensibles ;
- tests de non-fuite entre utilisateurs et rôles.

## 6. Modèle d'autorisation et responsabilités

| Acteur | Accès cible |
|---|---|
| SUPERADMIN | Accès global Owner ; paramètres globaux, décisions et opérations sensibles selon les protections existantes. |
| ADMIN | Uniquement modules et permissions explicitement délégués ; aucun droit implicite. |
| MODERATOR | Modules de modération explicitement accessibles ; accès aux documents et dossiers agence soumis aux contrôles supplémentaires prévus. |
| USER | Aucune interface Owner ; uniquement son compte et les fonctionnalités publiques/privées autorisées. |

Règles obligatoires :
- Les vérifications sont effectuées côté serveur pour chaque lecture sensible et chaque écriture.
- MODULE_OF et le masquage des liens dans le menu sont des aides de navigation, jamais des contrôles de sécurité.
- Le hub /staff/requests-hub reste accessible à l'équipe selon son contrat ; le service filtre les sections par délégation et les endpoints de détail/décision vérifient à nouveau leur propre permission.
- Un utilisateur ne reçoit jamais une permission par simple choix d'un type de compte, d'un badge d'affichage ou d'un libellé.
- Les pièces d'identité et justificatifs sont servis en no-store et uniquement après autorisation métier.
- Les décisions Premium et les opérations financières sensibles ne sont pas déléguées implicitement.
- Toute action sensible doit être journalisée avec acteur, objet, action, résultat, date et motif lorsque le workflow le requiert.

## 7. Contrats UI/API et états

Chaque écran doit documenter, dans sa fiche de module existante ou dans la documentation de son lot :
- objectif métier et rôle autorisé ;
- composant et route ;
- service frontend appelé ;
- endpoint, méthode HTTP et paramètres ;
- validation serveur et permission ;
- service propriétaire et tables ;
- réponse attendue et rafraîchissement ;
- erreurs et conflits ;
- journalisation ;
- tests d'acceptation.

États UI obligatoires :
- chargement ;
- vide ;
- erreur récupérable avec possibilité de réessayer ;
- accès refusé ;
- donnée obsolète/conflit si l'état a changé ;
- succès seulement après confirmation serveur ;
- état non vérifié si aucune preuve de contrôle récent n'existe.

Les formulaires de décisions doivent confirmer les conséquences importantes, exiger un motif lorsque le workflow le demande et empêcher les doubles soumissions. Les tableaux doivent conserver filtres, pagination, tri et états vides utiles.

## 8. Identité visuelle et responsive

Toutes les surfaces (Owner, Admin, Modérateur, compte utilisateur, agence, annonceur et visiteur) dérivent de l'identité officielle IKA SÔ.

- Une source de vérité pour logo, marque et palette.
- Composants partagés pour boutons, champs, badges, panneaux, tableaux, tiroirs et messages.
- Libellés métier en français compréhensible ; termes techniques réservés aux détails.
- Clair/sombre cohérents.
- Ordre de tabulation et libellés accessibles.
- Zones tactiles suffisantes sur mobile.
- Pas de texte, tableau, menu, bouton ou dialogue coupé ou chevauché.
- Sur petits écrans, remplacer les tableaux complexes par des cartes ou un défilement contrôlé.
- Préserver les URL profondes et l'état des filtres lorsque le parcours le permet.
- Aucune statistique fictive ni aperçu décoratif présenté comme une vraie donnée.

La conformité responsive n'est pas validée par cette conception : elle devra être testée sur navigateur, Android et ordinateur lors des lots de développement.

## 9. Phasage de réalisation progressive

| Lot | Contenu | Dépendances et critères de sortie |
|---|---|---|
| 0 — TASK-035 | Architecture, cartographie, source de vérité et critères | Livrables documentaires présents ; 27 constats couverts ; aucune modification applicative. |
| 1 — Paramètres canoniques | Logo, consentement analytique, activations, renvois paiement/étoile, champs accueil/SEO | Un seul éditeur par réglage ; contrats API et permissions testés ; aucun réglage perdu. |
| 2 — File de demandes | Annonceurs, annonces en attente, mise à la une, Premium | Une seule file ; filtres ; panneaux de détail ; endpoints métier et permissions conservés. |
| 3 — Signalements et confiance | Signalements personnes/annonces, réclamations, alertes et justificatifs | Une seule file de signalements ; alertes programmées séparées des alertes de confiance ; preuves protégées. |
| 4 — Commerce & finances | Navigation regroupée, catalogue central et pont legacy, paiements et commandes | Aucun changement de prix ou de règles financières implicite ; historiques préservés. |
| 5 — Compte et sécurité | Profil, notifications, consentement, MFA personnel/admin, pages orphelines | Un seul profil actif ; MFA personnel distinct ; anciens liens traités sans rupture. |
| 6 — Journaux et données partagées | Alias activité/audit, filtres, lectures communes et invalidation | Pas de fuite inter-comptes ; journaux de connexion distincts ; cache sûr. |
| 7 — Recette globale | Responsive, accessibilité, tests, non-régression et contrôle fonctionnel | Tests verts sur HEAD final ; scénarios par rôle ; recette navigateur ; preuve de persistance. |

Mise à jour du 09/12/2026 : le propriétaire a validé TASK-035 et autorisé le Lot 1, suivi sous TASK-036. La PR #220 du Lot 1 a été fusionnée par le propriétaire dans main à 19:43:47 UTC (commit `1de5304dece9039fa4f9d5ce210af4b66dfb72ef`). Le propriétaire a ensuite explicitement autorisé le Lot 2, suivi sous TASK-037, sur une branche dédiée sans migration ni déploiement. Les lots 3 à 7 restent non autorisés et exigent une décision distincte.

## 10. Matrice de tests d'acceptation à exécuter pendant le développement

| Domaine | Scénarios obligatoires |
|---|---|
| Navigation | Chaque item ouvre la route canonique ; aliases conservés ; aucun doublon dans le menu ; Ctrl+K ne propose pas plusieurs entrées équivalentes. |
| Permissions | USER refusé ; MODERATOR limité ; ADMIN sans délégation refusé ; ADMIN avec délégation autorisé seulement sur son module ; SUPERADMIN autorisé ; API testée directement sans passer par l'UI. |
| File de demandes | Chaque type visible seulement aux modules autorisés ; filtre/pagination ; action correcte ; concurrence et dossier déjà traité ; historique conservé. |
| Signalements | Personnes et annonces distinctes ; aucune ligne dupliquée ; assignation/commentaire/résolution/clôture testés ; action de classement tracée. |
| Logo | Un seul éditeur ; upload en attente ; publication ; logo public identique sur toutes les surfaces ; ancien endpoint compatible sans seconde écriture. |
| Consentement | Un seul contrôle utilisateur ; lecture/écriture ; retrait ; absence de collecte contraire au choix ; cache correctement invalidé. |
| Accueil | Hero et layout séparés ; fallback serveur/client identique ; brouillon, aperçu, publication et retour arrière vérifiés. |
| Catalogue | Codes historiques reliés ; aucun prix modifié ; commandes historiques toujours lisibles ; produit actif/inactif correctement appliqué. |
| MFA | Politique admin et enrôlement personnel indépendants ; refus côté serveur ; aucun secret affiché. |
| Journaux | Activité/audit filtrés ; connexion distincte ; export contrôlé et journalisé. |
| Responsive | Mobile étroit, tablette et desktop ; navigation, tableau, tiroir, formulaire, clavier et clair/sombre. |
| Non-régression | Routes publiques, profil, publication, annonces, paiements, Premium, modération et espace annonceur. |

## 11. Risques et décisions à ne pas prendre implicitement

1. Ne pas supprimer ika_offers tant que legacy_offer_code, commandes et lectures historiques n'ont pas été cartographiés.
2. Ne pas fusionner les alertes programmées des membres et les alertes de confiance.
3. Ne pas fusionner le MFA administratif et le MFA personnel.
4. Ne pas confondre nom de marque, titre SEO, hero d'accueil et structure des sections.
5. Ne pas déplacer les actions Premium ou financières vers un endpoint générique.
6. Ne pas réactiver compte-unifie.js ou créer une route /aide sans analyse des liens et parcours.
7. Ne pas supprimer ou renommer les anciennes routes sans inventaire des liens profonds et stratégie de compatibilité.
8. Ne pas modifier les règles commerciales, tarifs, commissions, remboursements ou activations commerciales pendant une simple consolidation d'interface.
9. Ne pas créer de cache commun pour des données personnelles ou des justificatifs sans tests d'isolation.
10. Ne pas considérer les données de production comme vérifiées : cette mission n'a pas consulté Render, Neon ou les données réelles.

## 12. Critères de validation de TASK-035

- [x] Le code actuel du Owner Control Center et des vues principales a été examiné.
- [x] Les routes, services, contrôles d'accès et sources de données pertinentes ont été cartographiés.
- [x] Les 27 constats TASK-034 ont chacun une décision de destination et de comportement cible.
- [x] Les distinctions métier à préserver sont documentées.
- [x] La navigation cible est définie par domaines.
- [x] Les contrats d'API existants et les extensions futures sont distingués.
- [x] Le modèle d'autorisation et les tests attendus sont décrits.
- [x] Le phasage progressif et les dépendances sont documentés.
- [x] Les documents de suivi et l'architecture technique sont mis à jour.
- [x] Aucun code applicatif, API, SQL, migration, donnée ou environnement de production n'a été modifié.
- [ ] Validation finale du propriétaire de l'architecture TASK-035.
- [ ] Autorisation distincte du premier lot de développement.

## 13. Limites de preuve

Cette livraison est une conception basée sur le code et les documents du commit de référence. Aucun test applicatif n'a été exécuté depuis cette session ; aucune recette navigateur, Android, Render ou Neon n'est revendiquée. Les endpoints cités comme existants ont été retrouvés dans le code ; les comportements cibles et extensions de la file centrale restent des propositions d'architecture à implémenter et tester dans des lots autorisés.

Aucune modification de code applicatif, API, schéma, migration, données, secret, configuration Render/Neon ou production n'a été effectuée.
