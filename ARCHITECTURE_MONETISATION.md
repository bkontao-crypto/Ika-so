# ARCHITECTURE DE LA MONÉTISATION — IKA SÔ

- Source : cahier d'ordonnance technique v1.0 du 28/11/2026 ; décisions du propriétaire A à D du 28/11/2026
- Branche : `feature/systeme-economique-ika-so` (fusion dans `main` uniquement après vérification finale du propriétaire)
- État : Phase 1 réalisée (socle). Phases 2 à 7 à faire.
- Numérotation des migrations (28/11/2026) : 096 = visites (PR #18), 097 = contacts centralisés (PR #19), **098 = monétisation (cette branche)**. Les phases suivantes commencent à 099. Aucun numéro en double.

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
| AGENCY | Compte agence | Rôle affiché « Agence immobilière » |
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

`economie.modules` (non délégable : seul le Superadmin modifie la configuration globale), `economie.revenus`, `economie.paiements`, `economie.tarifs`, `economie.produits`, `economie.commissions`, `economie.retraits`, `economie.remboursements`, `economie.partenaires`, `economie.campagnes`, `economie.rapports` — accordées au seul SUPERADMIN, délégables individuellement.

## 8. Phases suivantes (rappel)

3 : publication, abonnements, sponsoring. 4 : apporteurs. 5 : journal financier append-only, répartition, portefeuilles, retraits, transactions. 6 : leads, vérifications, visites, publicité, services, gestion immobilière. 7 : recette.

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
- Retour arrière de 103 : `scripts/rollback/103_annonces_par_formule_down.sql`, avant celui de 102.

## 12. Apporteurs d'affaires (Phase 4, serveur)

- Source : `docs/CAHIER_APPORTEURS.md` (§14 et décisions du 29/11). Distinct de l'annuaire des partenaires (`partners.js`), non touché.
- Migration `104_apporteurs_affaires.sql` : `ika_referral_partners` (inscription, code, statut), `ika_referral_activities` (barème : 5 activités, **0 et inactives**), `ika_referral_attributions` (prospect `user:<id>` ou `phone:<numéro>`, origine LINK/CODE/DECLARED, ACTIVE/REJECTED/CONTESTED, échéance), `ika_referral_commissions` (montant copié du barème, PENDING/VALIDATED/BLOCKED/REJECTED), `ika_referral_disputes`, `ika_referral_events`. Réglages : clé `referral` de `ika_superadmin_settings` (`attributionDays`, `rulesText`, `rulesVersion`). Retour arrière : `scripts/rollback/104_…` (refusé si une commission est validée).
- Règles pures : `server/lib/referral.js`. Service : `server/services/referrals.js`.
- Ouverture : monétisation générale + module `REFERRAL` pour s'inscrire ; un partenaire agit seulement si le Monetization Manager l'autorise (catégorie `PARTNER` = inscription validée, calculée dans `monetization.categoriesOf`).
- Lien `/?ref=CODE` : le code envoyé à l'inscription (`referralCode`) crée l'attribution, au mieux (jamais bloquant). Priorité : premier apporteur encore valable, verrou par prospect ; le perdant est enregistré avec son motif. Un numéro déclaré déjà inscrit est rattaché au compte (priorité unique).
- Aucun multiniveau : pas de parrain sur un partenaire, aucune activité de recrutement. Aucun paiement : `paymentsReceived` vide.
- Permissions : `economie.partenaires` (inscriptions, réglages), `economie.tarifs` (barème, activation confirmée), `economie.commissions` (commissions, contestations). Journal : `ika_moderation_audit` (`REFERRAL_*`) et `ika_referral_events`.

| Méthode et route | Contrôle |
|---|---|
| `GET /api/referral/rules` | public : état, règlement, barème actif |
| `GET /api/me/referral` | utilisateur : espace apporteur (§14.7) |
| `POST /api/referral/apply` | programme ouvert, règlement en vigueur accepté |
| `POST /api/referral/prospects` | apporteur validé et autorisé |
| `POST /api/referral/attributions/:id/commissions` | attribution active et valable de l'apporteur, activité active |
| `POST /api/referral/disputes` | apporteur validé ; attribution perdue ou commission refusée/bloquée |
| `GET /api/staff/economy/referral` | `economie.partenaires` |
| `PUT /api/staff/economy/referral/settings` | `economie.partenaires` |
| `PUT /api/staff/economy/referral/activities/:code` | `economie.tarifs` (`confirm` pour activer) |
| `POST /api/staff/economy/referral/partners/:id/decision` | `economie.partenaires` (APPROVE, REJECT, SUSPEND, REINSTATE) |
| `POST /api/staff/economy/referral/commissions/:id/decision` | `economie.commissions` |
| `POST /api/staff/economy/referral/disputes/:id/decision` | `economie.commissions` |
