# IKA SÔ — Historique des consentements newsletter

Date : 2026-12-04  
Branche : `feat/task-025-newsletter-consent-history-2026-12-04`  
Dépendance : PR #160 (suivi individuel des livraisons newsletter)

## Défaut constaté

Le consentement courant était représenté par la seule présence d'une ligne dans `ika_newsletter_optin`. L'inscription et le désabonnement modifiaient cette ligne sans conserver l'historique des changements.

## Modifications

- Migration 122 : création de `ika_newsletter_consent_events` avec événement, horodatage, origine et version de politique.
- Reprise des abonnements existants avec leur date `opted_in_at`, marqués `migration_backfill` et `legacy_unknown` : la migration ne prétend pas connaître la version exacte du texte de consentement historique.
- Inscription et désabonnement enregistrés dans la même transaction que le changement de l'état courant.
- Les requêtes idempotentes (déjà inscrit / déjà désabonné) ne créent pas de faux événements.
- Un échec d'écriture de l'historique annule également le changement d'état.
- Route personnelle `GET /me/newsletter/history`, rattachée à l'utilisateur authentifié, limitée aux 30 derniers événements et sans données de contact.
- Script de retour arrière fourni : `scripts/rollback/122_newsletter_consent_history_down.sql`.

## Tests ajoutés

- Historisation d'une inscription puis d'un désabonnement.
- Absence de doublons lors d'opérations idempotentes.
- Atomicité : si l'écriture d'historique échoue, l'état d'abonnement n'est pas modifié.
- Lecture de l'historique personnel et absence de données de contact dans la réponse.

## Limites et sécurité

- Les anciennes lignes actives ne prouvent que l'état courant et l'horodatage conservé dans `opted_in_at`. La migration les identifie donc comme historiques importés, sans inventer de consentement à une version précise de politique.
- Aucun IP, user-agent ou donnée sensible n'est stocké.
- Aucun courriel réel n'est envoyé et aucune migration n'est exécutée en production.
- PR en brouillon, empilée sur PR #160 ; aucune fusion ni aucun déploiement.
