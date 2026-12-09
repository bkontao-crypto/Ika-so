# Centre de contrôle — fiches d'instruction par module

Document de référence du Centre de contrôle Superadmin (`#/activations`). Une fiche par capacité :
ce qu'elle commande, sa source de vérité dans le code, ses prérequis obligatoires, ses options
facultatives, ses protections, ce qui se passe quand elle est désactivée, et son écran officiel.

Règle générale (feuille de route §3.1 et §6) : **une seule commande officielle par fonction**.
Les quatre commandes centralisées (Commentaires, Avis, Messagerie, Collecte d'audience) sont dans
le Centre ; toutes les autres restent dans leur écran métier et n'y sont affichées qu'en état.

Vocabulaire des états :

| État | Signification |
|---|---|
| Prêt — contrôle effectué | Activé **et** tous les contrôles obligatoires réussis récemment. |
| Actif — non vérifié | Activé, mais aucun contrôle récent n'a été exécuté. |
| Configuration requise | Un prérequis indispensable manque (fournisseur, secret, table, adresse publique). |
| Bloqué par une dépendance | Une capacité obligatoire est fermée. |
| Désactivé | Service volontairement arrêté. |
| Erreur / indisponible | Un contrôle technique a échoué (base ou service indisponible). |

---

## 1. Commentaires — commande centrale

- **Source de vérité** : `ika_superadmin_settings.main.modules.comments` (défaut : ouvert).
- **Écran** : Centre de contrôle (seule commande).
- **Prérequis obligatoires** : comptes et authentification ; publication d'annonces existante.
- **Protections maintenues quand c'est fermé** : signalement, masquage, modération.
- **Désactivé** : aucun nouveau commentaire ; les commentaires existants restent lisibles.
- **Contrôles** : base joignable, table `ika_comments` présente.
- **Assistant** : active tout de suite si les contrôles passent ; sinon indique l'étape manquante.

## 2. Avis sur les annonceurs — commande centrale

- **Source de vérité** : `ika_superadmin_settings.main.modules.reviews`.
- **Prérequis** : compte vérifié, annonceur existant.
- **Protections maintenues** : suppression, signalement, modération.
- **Désactivé** : aucun nouvel avis, aucune réponse ; les avis existants restent visibles.
- **Contrôles** : base, tables `ika_reviews` et `ika_profiles`.

## 3. Messagerie — commande centrale

- **Source de vérité** : `ika_superadmin_settings.main.modules.messaging`.
- **Prérequis obligatoires** : au moins deux comptes authentifiés, tables `ika_threads` / `ika_messages`.
- **Options facultatives** (ne bloquent jamais) : pièces jointes, notification e-mail, notification SMS.
- **Protections maintenues** : blocage et signalement.
- **Désactivé** : aucun envoi, y compris « Contacter » dans Découvrir ; conversations lisibles.
- **Contrôles** : base, tables de conversations.

## 4. Collecte d'audience — commande centrale

- **Source de vérité** : `ika_settings.analytics_enabled`, **prime** la variable `ANALYTICS_ENABLED`.
- **Prérequis** : base joignable ; collecte autorisée par l'hébergeur ; consentement du visiteur (protection).
- **Désactivé** : plus aucun nouvel événement écrit ; les événements existants restent.
- **Contrôles** : base, autorisation d'environnement.

## 5. Découvrir — écran officiel `#/rules`

- **Source de vérité** : `ika_superadmin_settings.account_rules.discoverEnabled`.
- **Protections** : modération des publications.
- **Désactivé** : liste vide, publications refusées.

## 6. Liens vidéo dans Découvrir — écran officiel `#/rules`

- **Source de vérité** : `...account_rules.discoverVideoLinks`.
- **Dépendance obligatoire** : Découvrir doit être ouvert (sinon l'assistant le signale et le serveur refuse).
- **Désactivé** : ajout de nouveaux liens refusé ; les liens existants restent affichés.

## 7. Alertes programmées — écran officiel `#/rules`

- **Source de vérité** : `...account_rules.alertsEnabled`.
- **Prérequis** : compte ; annonces consultables.
- **Option facultative** : envoi e-mail / SMS des alertes (la file interne fonctionne sans fournisseur).

## 8. Demande « Devenir annonceur » obligatoire — écran officiel `#/rules`

- **Source de vérité** : `...account_rules.advertiserApplicationRequired`.
- **Nature** : contrôle métier, pas un service. Désactivé, tout compte peut publier sans demande.

## 9. CRM — écran officiel `#/customize?tab=appearance`

- **Source de vérité** : `...main.modules.crm`.
- **Prérequis** : comptes, tables `ika_crm_leads`.
- **Option facultative** : WhatsApp Business.
- **Désactivé** : leads et fonctions WhatsApp du CRM refusés ; données conservées.

## 10. Premium — écran officiel `#/customize?tab=appearance`

- **Source de vérité** : `...main.modules.premium`.
- **Prérequis** : comptes, tables des offres (`ika_offers`, `ika_profiles`).
- **Option facultative** : paiement en ligne (sinon activation manuelle par l'équipe).
- **Désactivé** : nouvelles demandes et achats fermés ; abonnements en cours conservés jusqu'à échéance.

## 11. Paiement en ligne — écran officiel `#/payment-settings`

- **Source de vérité** : `ika_superadmin_settings.payments_policy.onlineEnabled`.
- **Prérequis obligatoires** : fournisseur déclaré et complet, secret de webhook (≥ 16 caractères),
  adresse publique en HTTPS. Fournisseur de démonstration interdit en production.
- **Nature** : décision **commerciale** — l'assistant exige une confirmation explicite.
- **Désactivé** : aucun paiement démarré ; les paiements déjà lancés restent confirmés.

## 12. Badge Étoile — écran officiel `#/star-settings`

- **Source de vérité** : `ika_superadmin_settings.star_badge_policy.enabled` (normalisé côté serveur).
- **Prérequis** : comptes, tables `ika_star_requests` / `ika_profiles`.
- **Options facultatives** : pièces justificatives, paiement en ligne du badge.
- **Nature** : décision commerciale quand le badge est payant.
- **Désactivé** : nouvelles démarches fermées ; badges déjà délivrés inchangés.

## 13. WhatsApp à la décision Premium — écran officiel `#/rules`

- **Source de vérité** : `...account_rules.whatsappDecisionEnabled`.
- **Prérequis obligatoires** : jeton WhatsApp, identifiant du numéro, modèle approuvé.
- **Option facultative** : module Premium.
- **Désactivé** : la décision Premium n'est pas envoyée par WhatsApp.

## 14. Journal de connexions — écran officiel `#/customize?tab=security`

- **Source de vérité** : `ika_settings.security_log_enabled`.
- **Prérequis** : table `ika_security_log`.
- **Protection** : l'audit des actions sensibles n'est jamais coupé par cette commande.

## 15. Mémorisation « Préférences » — écran officiel `#/customize?tab=services`

- **Source de vérité** : `...consent_services.preferences.enabled`.
- **Protection** : accord du visiteur obligatoire ; le navigateur ne charge rien sans lui.
- **Désactivé** : le service n'est plus proposé.

---

## Éléments volontairement sans interrupteur

| Élément | Classement | Décision |
|---|---|---|
| Inscription | workflow | Parcours d'entrée : le couper fermerait le site. |
| Publication d'annonces | workflow | Cœur du service ; limites et permissions existantes suffisent. |
| Favoris | workflow | Confort, aucune dépendance externe ; décision du propriétaire requise. |
| Visites | workflow | Suivi interne, aucun service à activer. |
| Abonnements annonceurs | commercial | Autorisation commerciale distincte. |
| Réclamations | workflow | Une coupure empêcherait le traitement des litiges. |
| Partenaires | commercial | Catalogue commercial. |
| Import d'annonces | workflow | Outil d'administration ponctuel. |
| Demandes de mise à la une | commercial | Monétisation distincte. |
| Sauvegarde et incidents | protection | Ne doit jamais être coupée par une commande fonctionnelle. |

## Réglages sans effet — décision

- **Modules « carte » et « WhatsApp » du réglage d'apparence** : non transformés en commande.
  Carte = cartographie déjà pilotée par le jeton Mapbox ; WhatsApp = canal, dépendant du fournisseur.
  Leur état réel est affiché en lecture seule parmi les fournisseurs et intégrations.
- **Langues et catégories** : réglage de présentation non lu par le site public. Il reste dans son
  écran de gestion et n'est pas présenté comme une activation.
