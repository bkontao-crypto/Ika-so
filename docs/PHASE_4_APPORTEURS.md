# Phase 4 — Programme des apporteurs d'affaires (conception)

Source : cahier d'ordonnance du 28/11/2026, §14 (rémunération §21 et versements §19–20 : Phase 5). Module du Monetization Manager : `REFERRAL`, fermé par défaut ; catégorie de compte : `PARTNER`.
Ce programme est **distinct** de l'annuaire des partenaires commerciaux (`ika_partners`, page publique « Partenaires »), qui n'est pas modifié.

## Décisions du propriétaire (29/11/2026, par formulaire)
- Première livraison : deux activités rémunérées seulement — **Propriétaire vérifié apporté** (`OWNER_REFERRED`) et **Agence cliente apportée** (`AGENCY_CLIENT`). Location, vente et acheteur qualifié dépendent de modules non encore construits (phases 5 et 6).
- Deux apporteurs pour le même prospect : **le premier apporteur gagne** tant que son attribution court. La contestation passe par l'équipe.
- Validité d'une attribution : **30 jours** par défaut (reconfirmé le 29/11 face à la PR #37 qui notait 90), réglable (réglage Superadmin `referral` : `attributionDays`, 1 à 365).

## Règles retenues (non ambiguës dans le cahier)
- Inscription : demande d'un compte existant (nom, téléphone, pays, ville, adresse, activité, moyen de paiement souhaité, acceptation du règlement) ; **validation manuelle** par l'équipe. Statuts : en attente, actif, suspendu, refusé.
- Identifiant : code de parrainage unique de 8 caractères (sans signes ambigus), utilisé aussi dans le lien de recommandation.
- Attribution : un prospect (compte utilisateur) n'a qu'une attribution en cours ; un apporteur ne peut pas se parrainer lui-même ; toute revendication refusée est journalisée.
- Commission : seulement pour un **résultat vérifiable** survenu pendant la validité de l'attribution (demande annonceur approuvée ; première commande payée d'une agence). Montant copié du barème au moment de l'apport ; **une seule commission par activité et par prospect**. Statuts : en attente, validée, bloquée, annulée.
- Aucune commission multiniveau : recruter un autre partenaire ne rapporte rien (§14.6). Il n'existe aucune activité de recrutement.
- Tout est inactif par défaut : sans barème actif dans `ika_referral_rates` et sans module `REFERRAL` ouvert, aucune commission n'est créée.
- Aucun versement en Phase 4 : le journal financier, les répartitions, le portefeuille et les retraits sont en Phase 5.

## Livraison par étapes
1. **Socle (cette étape)** : migration 104 (`ika_referral_partners`, `_attributions`, `_rates`, `_commissions`, `_events`), règles pures `server/lib/referral-rules.js`, test `test/referral-rules.test.js`.
2. **Fait (29/11)** — Service et routes : demande, décision de l'équipe, revendication par code, contestation, barèmes, tableau de bord du partenaire ; catégorie `PARTNER` dans `monetization.categoriesOf` ; permissions à définir ; tests PostgreSQL.
3. **Fait (29/11)** — Raccord : capture du code à l'inscription ; commission à l'approbation de la demande annonceur et à la première commande payée d'une agence.
4. **Fait (29/11, branche `feature/apporteurs-ecrans`)** — Interfaces : écran « Apporteurs d'affaires » du Owner Center (`referralView`), page `#/apporteur` (inscription, code reçu, espace §14.7), lien `/?ref=CODE` gardé jusqu'à l'inscription. Aucune entrée de menu du site n'est ajoutée : le propriétaire choisit où placer le lien (onglets réglables).

## Points ouverts
- Pièces justificatives de l'inscription (§14.2) : téléversement non prévu à l'étape 1.
- Texte du règlement des apporteurs et sa version : à fournir par le propriétaire.
- Suppression d'un compte : les partenaires, attributions et commissions du compte sont supprimés avec lui (clés étrangères en cascade) ; les écritures définitives viendront du journal financier (Phase 5).

## Étapes 2 et 3 réalisées (29/11/2026), reprises de la PR #37 sur ce socle
Décision du propriétaire : garder le socle de `main` ; la PR #37 n'est pas à fusionner.
- API : `GET /api/referral/rules`, `GET /api/me/referral`, `POST /api/referral/apply|claim|disputes` ; équipe : `GET /api/staff/economy/referral`, `PUT …/settings`, `PUT …/rates`, `POST …/partners|commissions|disputes/:id/decision`. Inscription : `referralCode` facultatif dans `POST /api/auth/register`.
- Permissions : `economie.partenaires` (inscriptions, réglages), `economie.tarifs` (barèmes), `economie.commissions` (commissions, contestations).
- Code après inscription : seulement par le prospect lui-même, et tant qu'il n'est ni annonceur approuvé ni client payant.
- Contestation acceptée d'une revendication : le prospect change d'apporteur (origine `STAFF`) ; les commissions en attente de l'ancien sont bloquées, les validées restent. Aucune commission n'est recréée pour un résultat antérieur.
- Non repris de la PR #37 : prospects déclarés par téléphone, déclarations d'activité par l'apporteur (le socle ne crée de commission que sur résultat vérifiable), activités acheteur / location / vente, détails de paiement et pièces justificatives (point ouvert), texte de règlement préécrit.
