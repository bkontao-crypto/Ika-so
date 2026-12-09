# ARCHITECTURE DE LA MONÉTISATION — IKA SÔ

- Source : cahier d'ordonnance technique v1.0 du 28/11/2026 ; décisions du propriétaire A à D du 28/11/2026
- Référence de code : branche principale `main`, commit de référence `f5bedf17610b2e4ee1bf4c25b2c4cf77e3bdae99` (09/12/2026).
- État documentaire révisé le 09/12/2026 : le socle, les commandes, plusieurs activateurs, les apporteurs, le journal financier, les portefeuilles, les retraits, les abonnements agences et le sponsoring disposent d'éléments de code dans le dépôt. Cela ne prouve ni leur déploiement sur Render, ni l'exécution des migrations en production, ni l'activation commerciale.
- Cette architecture décrit l'état du dépôt GitHub, pas un état de production certifié. Le site Render `https://ika-so-e1s2.onrender.com` n'a pas pu être interrogé pendant cette révision ; les réglages réels, les données et les parcours en ligne restent donc **NON VÉRIFIÉS**.
- Les numéros de migrations et leur état doivent être lus dans `migrations/` et les preuves de déploiement ; ne pas déduire qu'une migration est exécutée de sa seule présence dans Git.

## 1. Principe

**Fermé par défaut.** Un service payant n'est autorisé que si **toutes** les conditions sont vraies. Toute valeur absente, inconnue ou mal formée vaut refus. Ce mécanisme est volontairement distinct de `server/lib/modules.js`, qui est ouvert par défaut (comportement historique conservé).

| Niveau | Où | Valeur initiale |
|---|---|---|
| 1. Général | `ika_superadmin_settings`, clé `monetization` → `{ enabled: true }` | absent = désactivé |
| 2. Module (12) | `ika_monetization_modules.enabled` | `false` |
| 3. Catégorie de compte (7 × 12) | `ika_monetization_account_rules` | `false` |
| 4a. Pays par module | `ika_monetization_country_rules` | aucune ligne = refusé |
| 4b. Produit, pays, période, prix, devise, conditions | `ika_commercial_products` | créé `active = false` |

Ordre d'évaluation (`server/lib/monetization-policy.js`, `evaluate`) : général → module → catégorie → (parcours historique : pays s'il est donné) → produit existant → module du produit → produit actif → période → pays du produit et pays autorisé → catégories du produit → configuration tarifaire → devise du pays → version des conditions acceptée.

## 2. Composants

| Fichier | Rôle |
|---|---|
| `server/lib/monetization-policy.js` | Règle pure : 12 modules, `normalizeConfig`, `productErrors`, `evaluate`, motifs de refus en français |
| `server/lib/account-category.js` | Catégories de comptes et `resolveCategories` |
| `server/services/monetization.js` | Monetization Manager : lecture de la configuration (sans cache), `check` / `assertAllowed`, parcours historiques (`legacyOpen`, `assertLegacy`), écrans Superadmin, catalogue, simulation |
| `server/services/payments.js` | Paiements existants, inchangés dans leur mécanique ; l'achat en ligne exige en plus le Monetization Manager |
| `public/js/owner/v-economy.js` | Owner Center → « Gestion économique » : configuration et catalogue |
| `migrations/098_monetisation_configuration.sql` | Tables, 12 modules, 84 règles à `false`, permissions `economie.*` |
| `scripts/rollback/098_monetisation_configuration_down.sql` | Retour arrière |

## 3. Catégories de comptes

Une catégorie de base exclusive (agence > propriétaire professionnel > annonceur > standard), plus les catégories qui s'y ajoutent (Premium, administrateur, partenaire). **Un service est autorisé si l'une des catégories du compte l'est.**

| Clé | Libellé | Correspondance |
|---|---|---|
| STANDARD | Compte standard | Aucun autre statut |
| ADVERTISER | Compte annonceur | Demande annonceur approuvée |
| AGENCY | Compte agence | Rôle déclaré « Agence immobilière » + dernière demande de type `AGENCE` au statut `APPROVED` + `agency_verified_at` non nul (RCCM le plus récent accepté par un ADMIN habilité) |
| PRO_OWNER | Propriétaire professionnel | Rôle affiché « Propriétaire professionnel » (nouveau, décision B) |
| PREMIUM | Compte Premium | `premium_until` dans le futur |
| PARTNER | Compte partenaire | Réservé à la Phase 4 (aucun compte aujourd'hui) |
| ADMIN | Compte administrateur | MODERATOR, ADMIN, SUPERADMIN |

## 4. Parcours historiques (décision A)

| Parcours | Conditions d'achat en ligne |
|---|---|
| Mise à la une (`BOOST`) | paiement en ligne ouvert + fournisseur configuré + offre active + **général** + **module SPONSORED** + **catégorie** |
| Premium (`PREMIUM`) | idem + module Premium ouvert + **module SUBSCRIPTIONS** |

Chaque parcours garde son interrupteur propre : ouvrir l'un n'ouvre pas l'autre. Les octrois manuels, demandes gratuites et abonnements en cours ne sont pas touchés. Le repli permissif de `payments.js` (paiement ouvert sans lecture du réglage) est supprimé.

## 5. Catalogue

- Prix entier dans la plus petite unité de la devise ; devise imposée par le pays (`ika_countries.currency`).
- Modes : `FIXED`, `PER_PERIOD` (durée obligatoire), `PERCENT` (points de base, 1 à 10 000).
- Un produit est toujours enregistré inactif ; l'activation demande `confirm: true` et une configuration tarifaire valide.
- Modifier un prix exige la permission `economie.tarifs` en plus de `economie.produits`.
- Changer le texte des conditions crée une nouvelle version : l'acheteur doit accepter la version en cours.
- La photographie du prix et des conditions est faite par les commandes (§9) : modifier un produit ne change jamais une commande existante.

## 6. API (toutes contrôlées côté serveur)

| Méthode et route | Permission |
|---|---|
| `GET /api/staff/economy/monetization` | `economie.modules` |
| `PUT /api/staff/economy/monetization/global` `{enabled, confirm}` | `economie.modules` |
| `PUT /api/staff/economy/monetization/modules/:code` | `economie.modules` |
| `PUT /api/staff/economy/monetization/modules/:code/categories/:category` | `economie.modules` |
| `PUT /api/staff/economy/monetization/modules/:code/countries/:country` | `economie.modules` |
| `POST /api/staff/economy/monetization/simulate` | `economie.modules` |
| `GET` / `PUT /api/staff/economy/products` | `economie.produits` (+ `economie.tarifs` si prix changé) |
| `PUT /api/staff/economy/products/:code/active` `{active, confirm}` | `economie.produits` |

Commandes (§9) :

| Méthode et route | Contrôle |
|---|---|
| `POST /api/orders` `{productCode, country?, quantity?, termsVersion, target?}` | utilisateur actif + Monetization Manager |
| `POST /api/orders/:id/pay` | propriétaire de la commande + nouveau contrôle du Monetization Manager + paiement en ligne ouvert |
| `POST /api/orders/:id/cancel` | propriétaire ; commande en attente ou en échec seulement |
| `POST /api/orders/:id/refund-request` `{reason}` | propriétaire ; motif de 5 caractères au moins |
| `GET /api/me/orders?page=` | propriétaire (50 par page) |
| `GET /api/orders/catalog/:module?country=` | utilisateur ; produits actifs que le Monetization Manager lui autorise |
| `GET /api/me/publication-credits` | utilisateur ; son solde `{free, used}` |
| `GET /api/staff/economy/orders?status=&page=`, `GET /api/staff/economy/orders/:id` | `economie.paiements` |
| `POST /api/staff/economy/orders/:id/reject-refund` | `economie.remboursements` |

Activer exige `confirm: true` (sinon 400). Chaque changement est inscrit dans `ika_moderation_audit` (`MONETIZATION_CHANGE`, `COMMERCIAL_PRODUCT_CHANGE`).

## 7. Permissions

`economie.modules`, `economie.revenus`, `economie.paiements`, `economie.tarifs`, `economie.produits`, `economie.commissions`, `economie.retraits`, `economie.remboursements`, `economie.partenaires`, `economie.campagnes`, `economie.rapports` — réservées au SUPERADMIN et non délégables (politique P0, migration 117).

## 8. État consolidé des phases au 09/12/2026

| Domaine | État dans le dépôt `main` | Limite de preuve |
|---|---|---|
| Phase 1 — socle et Monetization Manager | Présent : politique, catégories, services, catalogue, permissions et interface Owner Center. | Paramètres et activation réels en production non vérifiés. |
| Phase 2 — commandes et paiements | Présent : commandes, lignes figées, événements, paiements, factures, webhooks et parcours Owner Center/client. | Fournisseurs CinetPay/PayDunya et paiements réels non certifiés par ce document ; tests en conditions réelles non établis. |
| Phase 3 — publication, Premium, boosts et sponsoring | Présent dans le code : crédits de publication, activateurs, abonnements Premium, abonnements agences et campagnes sponsorisées. Migrations 102/103 et 113/115 présentes dans le dépôt. | Migration 113 et 115 ne sont pas prouvées exécutées en production. Produits et interrupteurs peuvent rester fermés. L'interface sponsoring ne propose pas encore le format visuel + lien (voir audit TASK-016). |
| Phase 4 — apporteurs d'affaires | Présent côté serveur : règles, inscriptions/commissions, contestations et raccords au journal. | Parcours UI complet et disponibilité réelle doivent être confirmés sur le site ; le journal dépend de son interrupteur et de la reprise historique. |
| Phase 5 — journal, répartition, portefeuilles et retraits | Implémentation présente : migrations 106 à 111, services de journal/portefeuille/retraits, PayDunya PUSH préparé pour Orange Money Mali, contrôles et tests documentés. | Portefeuille = suivi de sommes dues, pas compte bancaire. Retraits désactivés par défaut. Leur ouverture reste conditionnée à la confirmation réglementaire au Mali et à la reprise des commissions ; aucun paiement réel ni déploiement n'est prouvé ici. Transactions immobilières et commissions vente/location restent à traiter selon le backlog métier. |
| Phase 6 — autres revenus et services | Non certifiée par la présente réconciliation. | Leads, vérifications, visites payantes, publicité, services professionnels et gestion immobilière nécessitent un audit fonctionnel distinct. |
| Phase 7 — recette générale | Non certifiée. | Aucun parcours complet de recette production, mobile/desktop, paiements et permissions n'a été exécuté dans cette révision. |

**Règle de lecture :** « présent dans le dépôt » signifie que des fichiers/services/migrations sont visibles dans Git ; « opérationnel sur le site » exige une vérification du déploiement, de la base, des interrupteurs, des API et du parcours utilisateur. Ces niveaux ne sont pas interchangeables.

## 9. Commandes (Phase 2)

- Migrations : `100_commandes.sql` (tables `ika_commercial_orders`, `ika_order_items`, `ika_order_events`, `ika_payments.order_id` et `currency`) puis `101_commandes_paiements.sql` (statuts du §17.2, référence `CMD-AAAA-NNNNNN`, module, conditions acceptées, cible, dates de suivi ; `ika_payments.kind` accepte `ORDER`, `offer_code` facultatif pour ces seuls paiements ; `ika_invoices.currency` et `order_id`). Retours arrière : `scripts/rollback/101_…` puis `100_…` (le 101 est refusé s'il existe des paiements de commandes).
- Règles pures : `server/lib/orders.js` (statuts §17.2, transitions, `lineAmount`). Service : `server/services/orders.js` (création, paiement, annulation, remboursement, Owner Center, activateurs par module).
- Statuts (§17.2) : Brouillon, En attente, Paiement initié, Paiement confirmé, Échec, Annulée, Remboursement demandé, Remboursée, Service activé, Service expiré. Toute transition absente de `ORDER_TRANSITIONS` est refusée (409). Une confirmation tardive du fournisseur après échec ou annulation reste tracée (l'argent a été reçu).
- Le navigateur n'envoie que le code produit, le pays, la quantité et la version des conditions ; prix, devise et conditions sont lus en base et copiés dans la ligne. Commande identique en attente depuis moins de 30 min : reprise (double clic). Produit gratuit : directement « Paiement confirmé ». Produit `PERCENT` : refusé (commission, Phase 5).
- Paiement : `payments.reserveOrderPayment` (XOF seulement tant qu'aucun fournisseur multi-devise n'est raccordé : autre devise → 409) puis `startOrderPayment`. Seul le webhook signé du fournisseur confirme ; montant et devise vérifiés contre la commande ; rejeu idempotent. Facture avec devise et commande. Notification après validation.
- Activation : `orders.registerActivator(module, { activate, deactivate })` — aucun module branché en Phase 2 (la commande reste « Paiement confirmé »). Remboursement : désactivation puis « Remboursée ».
- Écran : Owner Center → Gestion économique → Commandes (filtre, totaux par devise, détail avec lignes figées, paiements, historique). Client : page Paiements (libellé « Commande », devise).
- Fournisseurs réels (CinetPay, PayDunya) : jamais testés en conditions réelles ; seul le fournisseur d'essai signé est couvert par les tests.

## 10. Activateurs (Phase 3A)

`server/services/economy-activators.js`, branché dans `createServices`. Chaque activateur : `validate` (création ET paiement), `activate` (dans la transaction du webhook), `deactivate` (remboursement). Durée = `duration_days` figée × quantité (10 ans au plus).

| Module | Effet (mécanisme existant réutilisé) | Contrôles |
|---|---|---|
| `SPONSORED` | `ika_listings.featured_until` prolongée | cible `{type:"listing"}` du demandeur, publiée et visible ; plafond `featured_max` (places occupées, paiements et commandes en cours) ; jamais de badge de vérification |
| `SUBSCRIPTIONS` | `ika_profiles.premium_until` prolongée + ligne `ika_premium_grants` | pas de cible ; module Premium ouvert |

Échéance : `orders.expireDue()` toutes les 5 minutes (`server/index.js`) fait passer « Service activé » → « Service expiré ». L'effet lui-même s'arrête à sa date.

## 11. Publication payante (Phase 3B)

- Quota gratuit = plafond existant d'annonces actives (`listingCapIndividual` / `listingCapAgency`, 0 = illimité). Aucun nouveau réglage.
- Activateur `PUBLICATION` : une commande payée crée des crédits sur le compte (`ika_publication_credits`, migration 102), sans cible. Le paiement ne publie rien : la modération décide.
- `listings.create` : au-delà du quota, et si les interrupteurs (général, module, catégorie du compte : `monetization.moduleOpen`) sont ouverts, un crédit libre est consommé dans la transaction de création. Fermé = plafond d'origine. Après sa première annonce un compte est « annonceur » : ouvrir aussi la catégorie `ADVERTISER`.
- **Exception : un abonnement actif ouvre la publication** (décision du propriétaire, 29/11/2026). `publicationCredits.open` (`server/services/publication-credits.js`) est vrai si le module PUBLICATION l'est, OU si la monétisation est allumée en général ET que le compte a un Premium en cours (`ika_profiles.premium_until > now()`). La coupure générale reste prioritaire ; toute erreur = fermé. Un crédit libre reste nécessaire pour dépasser le quota : un abonné sans annonces incluses voit toujours le message de plafond. Test : `test/publication-abonnement-ouvre.test.js`.
- Période payée (`period_ends_at`) : fixée à la première validation, depuis le début effectif ; borne la date de fin ; jamais relancée par une nouvelle validation. Une annonce programmée ne peut pas dépasser la durée payée.
- Une annonce n'est hors quota gratuit que pendant sa période payée : prolongée au-delà, elle y revient.
- Annonce refusée : elle garde son crédit (nouvel envoi possible). Remboursement : seuls les crédits libres sont retirés ; les crédits déjà utilisés ne sont pas repris (décision du propriétaire, 29/11/2026).
- Écran client : `#/formules` (`public/js/pages/formules.js`) pour publication, mise en avant et abonnement ; commandes en attente à payer ou annuler.
- Retour arrière : `scripts/rollback/102_credits_publication_down.sql`, avant ceux des 101 et 100.
- Nombre d'annonces par formule (migration 103) : le champ `quantity` du produit = annonces incluses dans UN achat, réglable dans le Centre propriétaire (1 à 1000). La commande le fige (`ika_order_items.listings_included`) : changer le produit ensuite ne touche ni les commandes ni les crédits existants.
  - PUBLICATION : crédits = annonces incluses × nombre d'achats, chacun de la durée du produit. Champ vide = 1 annonce par achat (comportement d'avant).
  - SUBSCRIPTIONS : les annonces incluses s'ajoutent au quota gratuit pendant toute la durée achetée (durée du produit × achats), décision validée par le propriétaire le 29/11/2026. Champ vide = Premium seul.
  - SPONSORED : toujours une annonce par achat (le champ est ignoré).
  - Remboursement : seuls les crédits libres de la commande sont retirés, pour les deux modules.
- Garde-fous (correctif du 29/11) : un crédit d'abonnement non utilisé ne compte plus dès que la commande a expiré (filtre `USABLE`, rien n'est supprimé) ; une commande de plus de 1 000 annonces, ou un abonnement avec annonces incluses de plus de 3 660 jours, est refusée avant paiement.
- Retour arrière de 103 : `scripts/rollback/103_annonces_par_formule_down.sql`, avant celui de 102.

## 12. Apporteurs d'affaires (Phase 4, serveur)

- Socle : migrations 104 et 105 (contestations), règles `server/lib/referral-rules.js`, service `server/services/referral.js`. Distinct de l'annuaire `ika_partners`.
- Ouverture : monétisation générale + module `REFERRAL` + catégorie « Partenaire » (apporteur au statut `ACTIVE`). Inscriptions fermées tant que le règlement n'est pas saisi.
- Commission : créée par le serveur seulement (demande annonceur « particulier » approuvée ; première commande payante confirmée d'une agence), en attente, montant copié du barème actif, puis validée par l'équipe. Remboursement de la commande : commission bloquée. Aucun versement (Phase 5), aucun multiniveau.
- Barème appliqué : pays de l'apporteur pour un propriétaire, pays de la commande pour une agence.
- Un raccord en échec ne bloque jamais l'inscription, l'approbation ou le paiement : il est journalisé (`referral_*_failed`). La commission manquée n'est alors pas rejouée automatiquement.
- L'apporteur ne reçoit aucune identité ni coordonnée de ses prospects.


## 13. TASK-016 — abonnements agences et sponsoring de campagnes (migration 113, branche dédiée)
- L'abonnement agence est distinct de Premium : aucune écriture dans `ika_profiles.premium_until` ni dans les grants Premium.
- Les trois formules `STANDARD`, `PROFESSIONNELLE`, `ENTREPRISE` référencent les produits commerciaux `AGENCY_*`. Les tarifs initiaux indicatifs sont 5 000, 15 000 et 30 000 FCFA/mois. Les durées permises sont 1, 3, 6 et 12 mois ; montant facturé = prix mensuel serveur × nombre de mois, sans remise automatique.
- `ika_agency_plans` stocke les avantages configurables ; `ika_agency_subscriptions` porte l'entitlement courant ; `ika_agency_subscription_periods` fige chaque achat, tarif, durée et avantages ; `ika_agency_subscription_events` conserve le journal append-only.
- Échéance : alerte J-7, grâce de 3 jours, puis statut SUSPENDED. La suspension retire les avantages mais ne supprime ni profil ni annonces. Les dates sont calculées en mois calendaires, avec correction de fin de mois.
- Le quota `listingCap` est raccordé au contrôle serveur de publication. Les autres avantages ne doivent être affichés comme disponibles qu'après implémentation de leur contrôle effectif. Les avantages achetés sont lus depuis la photographie de période active ; une modification de catalogue ne change pas un achat antérieur.
- Les remboursements restent manuels et tracés. Le retrait d'un remboursement ne doit pas annuler une période postérieure valide ; la restauration repart de la dernière période non remboursée.
- Les campagnes payantes utilisent les produits `SPONSOR_CAMPAIGN_3D/7D/15D/30D`, les prix initiaux indicatifs 1 000/2 000/3 500/5 000 FCFA. Une campagne conserve un seul `sponsored_placement` : HOMEPAGE, CITY, NEIGHBORHOOD, CATEGORY ou RECOMMENDATIONS.
- Après paiement confirmé, la campagne reste DRAFT jusqu'à validation Superadmin ; la durée commence à l'approbation. Les nouvelles campagnes sont servies par groupes de trois, triées par impressions croissantes, puis dernière diffusion la plus ancienne et identifiant stable. Seules les campagnes renvoyées voient leur compteur incrémenté. L'ancien flux de campagnes manuelles est conservé sur l'accueil.
- Les produits agence et sponsoring sont initialisés inactifs ; l'ouverture exige les interrupteurs généraux, module, catégorie, pays et produit existants. Le modèle WhatsApp agence est séparé (`WHATSAPP_TEMPLATE_AGENCY_SUBSCRIPTION`) et reste désactivé sans modèle Meta approuvé.
- Migration 113 et son rollback protégé sont présents dans `main` ; la PR #101 a été fusionnée le 01/12/2026. La présence de la migration dans Git ne prouve pas son exécution sur la base de production.
- Complément technique : un index unique partiel interdit deux commandes PENDING/PAYMENT_INITIATED simultanées sur la même campagne. L'accueil et la recherche consomment les placements HOMEPAGE, CITY, NEIGHBORHOOD, CATEGORY et RECOMMENDATIONS selon le contexte ; un placement CITY est également éligible sur la page d'un quartier de cette ville.

## 14. Vérification du site et limites de cette révision (09/12/2026)

- Le code a été réconcilié avec le contenu de `main` au commit `f5bedf17610b2e4ee1bf4c25b2c4cf77e3bdae99` et avec les documents `docs/PORTEFEUILLES.md`, `docs/RETRAITS.md` et `AI_CONTROL/03_TASKS/TASK-016_AUDIT_TECHNIQUE_SPONSORING.md`.
- La PR #101 est fusionnée ; les anciennes mentions « branche dédiée » et « PR non fusionnée » ont été corrigées.
- Le code contient les services et migrations décrits dans le tableau de la section 8. Les migrations ne sont pas déclarées exécutées simplement parce qu'elles existent dans le dépôt.
- L'accès au site Render n'a pas abouti pendant l'audit. Aucune session Superadmin, API de production, base Neon, configuration Render, paiement réel ou parcours utilisateur en ligne n'a été vérifié.
- Les tests applicatifs n'ont pas été exécutés pendant cette révision documentaire. Les résultats CI cités dans les documents spécialisés restent des preuves historiques liées à leurs SHA, et non une nouvelle validation de ce commit.
- Pour certifier l'état opérationnel, il reste à relever sur l'environnement effectivement déployé : SHA déployé, migrations appliquées, valeurs des interrupteurs globaux/modules/catégories/pays/produits, état des fournisseurs, permissions Superadmin, parcours commande-paiement-activation-remboursement, abonnements agences, campagnes, commissions et retraits. Ne jamais activer les retraits dans le cadre de cette vérification.

**Conclusion :** l'architecture du dépôt est nettement plus avancée que ne l'indiquait l'introduction historique. La monétisation n'est toutefois pas déclarée intégralement opérationnelle sur le site : la preuve de déploiement et la recette production manquent.
