# Rapport TASK-031 — cadrage et protocole de travail

Date : 05/12/2026  
Branche : `feature/task-031-secure-chat-attachments-2026-12-05`

## Autorisation et limites
Le propriétaire autorise le développement de la tranche pièces jointes et médias sécurisés. Aucun merge automatique, aucun déploiement et aucune opération sur la production ne sont autorisés.

## Précontrôle des branches
Les recherches de branches liées à TASK-031, messagerie et médias n'ont pas retourné de branche TASK-031 préexistante. Des branches antérieures TASK-025, TASK-029 et WhatsApp existent ; elles ne doivent pas être réutilisées ou écrasées sans analyse de leur contenu. La recherche des PR récentes de l'utilisateur n'a retourné aucune PR ouverte ; cette vue n'est pas une preuve exhaustive de toutes les PR du dépôt.

## Règles permanentes
1. Avant toute création de branche, consulter les branches distantes et les PR ouvertes/non fusionnées pertinentes.
2. Examiner les commits et fichiers des branches candidates ; réutiliser ou rebaser si pertinent, ne pas créer de doublon.
3. Ne jamais introduire les marqueurs Git standards de début, séparation et fin de conflit.
4. Rechercher ces marqueurs avant commit/PR ; toute détection bloque la livraison jusqu'à résolution propre et contrôle du diff.
5. Mettre à jour les documents de suivi après chaque tranche, sans prétendre qu'un travail ou test a été réalisé s'il ne l'a pas été.

## Périmètre fonctionnel
- Ajouter des pièces jointes et médias privés à la messagerie.
- Préserver les conversations textuelles, leur historique et leurs contrôles d'accès existants.
- Reporter les vocaux, réactions, groupes et fonctions de présence aux tranches ultérieures.

## Exigences techniques à auditer et implémenter
- Stockage privé et accès par autorisation serveur à chaque lecture.
- Vérification que l'utilisateur appartient à la conversation concernée.
- Contrôle du contenu réel, du type MIME et de la taille.
- Quarantaine et analyse antimalware selon les capacités de l'infrastructure.
- Liens de téléchargement temporaires, protection IDOR, limitation de débit et journalisation sans exposer les contenus.
- Ne pas réutiliser la route publique des médias d'annonces pour des médias privés.
- Migration additive uniquement si nécessaire, après détermination du prochain numéro disponible ; rollback prudent, sans effacer les fichiers ou données utilisateur.
- Tests d'accès autorisé/refusé, isolation, fichiers falsifiés/malveillants, expiration, limites et non-régression texte.

## Directive impériale
La directive impériale fournie dans le projet a été relue. Elle impose l'exécution réelle, la continuité documentaire, les tests, l'absence de fausses confirmations et la protection des environnements de production.

## État mis à jour — 05/12/2026
### Réalisé sur la branche
- Validation des signatures JPEG, PNG, WebP, PDF et audio MPEG/OGG/WebM/MP4 ; faux MIME refusés ; plafond de 2 Mo.
- Migration additive 134 pour la table de liaison privée et l'extension des MIME de `stored_files`, avec rollback qui refuse de supprimer des pièces jointes ou des fichiers audio.
- API d'envoi transactionnel et téléchargement protégé par appartenance au fil ; blocage entre membres ; réponse sans cache et téléchargement forcé.
- Quota provisoire : 10 fichiers et 10 Mo par compte et par jour UTC, protégé par verrou transactionnel.
- Signalement utilisateur, consultation staff limitée aux fichiers signalés avec permission `moderation.review` et journal d'audit, retrait motivé.
- Export des métadonnées, suppression des fichiers lors de la suppression du compte et exclusion des fichiers référencés du nettoyage des orphelins.
- Tests unitaires de signatures/taille, quota, non-membre, blocage, accès modération/audit et test d'existence de la table après migration.

### À valider / restant
- CI #4285 : PASS (installation, contrôle du service worker, tests complets, syntaxe UI Owner Control, contrôles PostgreSQL du schéma et test du garde rollback). CI #4292 en cours après les derniers durcissements MIME et rate limits.
- Test PostgreSQL dédié : colonne de rattachement nullable pour purge, FK ON DELETE SET NULL et contrainte MIME audio vérifiés ; garde de rollback vérifiée. Test de concurrence du quota sur une base jetable reste à compléter.
- Interface web/mobile d'envoi, affichage, téléchargement et signalement non raccordée à ce stade.
- Antivirus non intégré : la spécification C-4 note qu'il n'est pas prévu dans l'architecture actuelle et demande de réexaminer le risque avant ouverture publique.
- Les liens temporaires ne sont pas séparés du contrôle de session : chaque lecture est protégée par la session et l'appartenance au fil.
- Quota 10 fichiers / 10 Mo par jour UTC, 10 uploads/heure, 120 téléchargements/heure membre, 60 téléchargements/heure staff et 10 signalements/heure : valeurs proposées/provisoires, à confirmer avant activation.
- Aucune migration exécutée sur une base réelle ; aucun merge, déploiement ou changement Neon/Render/production.
