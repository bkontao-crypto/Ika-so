# IKA SÔ — Fiabilisation des notifications hors site

Date : 2026-12-04  
Branche : `fix/task-025-notifier-template-2026-12-04`  
Base : `main`

## Défauts traités

- Le modèle de texte des e-mails de nouveau message pouvait afficher littéralement `${brand()}` au lieu du nom réel de la marque.
- Une panne d'un canal (e-mail, SMS ou WhatsApp) pouvait interrompre le traitement des autres canaux activés pour la même personne.
- Les échecs de fournisseur doivent libérer la réservation de quota correspondante afin qu'une nouvelle tentative soit possible.

## Modifications

- Correction de l'interpolation du nom de marque dans l'e-mail `MESSAGE`.
- Isolation des erreurs par canal : un échec e-mail ne bloque pas le SMS, et réciproquement.
- Réservation e-mail/SMS annulée en cas d'échec du fournisseur ; les envois réussis conservent leur limite horaire/journalière.
- Erreurs WhatsApp et lecture du réglage superadmin isolées sans interrompre les autres canaux.
- Journalisation des erreurs de fournisseur via le logger existant, sans inclure le corps du message ni les coordonnées du destinataire.
- Le retour expose `error: true` si au moins un canal activé a échoué, même lorsqu'un autre canal a réussi.

## Tests ajoutés

- E-mail `MESSAGE` : vrai nom de marque et absence du contenu privé.
- Panne e-mail puis nouvelle tentative réussie.
- Panne SMS puis nouvelle tentative, sans consommation du quota journalier.
- Indépendance des canaux e-mail et SMS.

## Limites

- Les quotas restent en mémoire du processus, comme dans l'implémentation existante ; ils ne sont pas distribués entre plusieurs instances.
- Aucune notification réelle envoyée pendant les tests.
- Aucun changement de configuration fournisseur, aucune migration, aucun accès à Render/Neon/production.
- PR en brouillon, non fusionnée et non déployée.

## Durcissement complémentaire des journaux

- Les messages bruts d'erreur fournisseur ne sont plus journalisés : ils peuvent contenir une adresse e-mail, un numéro de téléphone ou un extrait de contenu privé.
- Seul un code fournisseur strictement normalisé est conservé ; à défaut, le code générique `PROVIDER_ERROR` est utilisé.
- Une défaillance du logger est absorbée et ne bloque pas le traitement des autres canaux.
- Tests ajoutés pour l'absence de fuite de données et l'indépendance vis-à-vis du logger.

## Addendum CI — correction PR #163 (04/12/2026)
- Cause du contrôle en échec : le test WhatsApp utilisait une fixture avec `whatsapp_enabled: false`, donc le réglage `whatsappOn()` n'était jamais exécuté ; le test attendait à tort `error: true`.
- Correction : fixture activée pour le consentement WhatsApp ; le test exerce maintenant réellement l'échec de lecture du réglage sans empêcher e-mail/SMS.
- Vérification GitHub Actions du HEAD `41b3d9cef6439b1025be227549243ffd0a44f6c5`, run #3670 : `npm ci` OK, `stamp-sw:check` OK, `npm test` OK ; job terminé avec succès.
- Aucun envoi réel, aucune migration, aucun merge ni déploiement. PR reste en brouillon.
