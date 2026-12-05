# IKA SÔ — Suivi individuel des newsletters et reprises sûres

Date : 2026-12-04  
Branche : `fix/task-025-newsletter-recipient-retries-2026-12-04`  
PR proposée : dépend de la PR #158 (récupération du verrou newsletter)

## Défaut traité

L'envoi précédent parcourait les abonnés sans enregistrer le résultat par personne. Après un envoi partiel, une relance pouvait donc renvoyer un message à un destinataire déjà servi.

## Modifications

- Migration 121 : table `ika_newsletter_deliveries`, clé unique newsletter/utilisateur, état, nombre de tentatives, dernière erreur et date d'envoi.
- `sendNewsletter` suit chaque destinataire individuellement.
- Un destinataire `SENT` n'est jamais renvoyé.
- Un refus explicite HTTP 4xx du fournisseur devient `FAILED` et peut être retenté.
- Un statut `SENDING` ou un résultat réseau/HTTP 5xx ambigu devient `UNKNOWN` ou reste en cours ; il n'est pas relancé automatiquement afin d'éviter un doublon si le fournisseur a accepté le message.
- Les newsletters partiellement terminées restent en brouillon, avec bilan et audit transactionnel.
- Route protégée `GET /staff/owner/newsletters/:id/deliveries` : expose uniquement les compteurs `SENDING`, `SENT`, `FAILED`, `UNKNOWN`, après contrôle `owner.stats` ; aucune adresse n'est exposée.
- Le verrou d'envoi abandonné est récupérable après deux heures ; les destinataires encore `SENDING` seront classés comme incertains, pas renvoyés.
- Les erreurs de lecture des abonnés libèrent le verrou (changement repris de la PR #158).
- Script de retour arrière fourni : `scripts/rollback/121_newsletter_delivery_tracking_down.sql`.

## Tests ajoutés

- Refus explicite sur un destinataire, succès sur l'autre, puis relance : seul le destinataire refusé est renvoyé.
- Erreur réseau ambiguë : destinataires placés en `UNKNOWN`, aucune relance automatique.
- Classification fournisseur : HTTP 4xx = `FAILED`, HTTP 5xx = `UNKNOWN`, coupure réseau = état ambigu.
- Résumé des livraisons : autorisation, 404 si newsletter absente, compteurs sans divulgation des e-mails.

## Limites importantes

Le fournisseur est appelé par HTTP et la base PostgreSQL ne peut pas partager une transaction atomique avec son API. Si la connexion tombe après acceptation par le fournisseur mais avant confirmation à l'application, il est impossible de savoir avec certitude si le message est parti. Cette livraison met donc le destinataire en quarantaine `UNKNOWN` plutôt que de risquer un doublon. La vérification doit se faire dans le tableau de bord du fournisseur avant toute correction manuelle.

## Validation / exploitation

- Aucun courriel réel envoyé pendant les tests.
- Aucun compte abonné réel ni base de production utilisée.
- Migration non exécutée en production.
- CI à contrôler après ouverture de la PR.
- PR en brouillon ; aucune fusion ni aucun déploiement.
