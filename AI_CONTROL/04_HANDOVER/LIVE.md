# Relais IKA SÔ — 13/12/2026 — TASK-050 formulaire annonceur simplifié

- Dépôt : bkontao-crypto/Ika-so.
- Base/intégration : Nouvelle/Conception_de_sponsoring, base de travail vérifiée au commit 250e4b79525de3551a716bbea92acd582382a089.
- Branche active : fix/task-050-upload-image-formulaire-simple-2026-12-13.
- Niveau A autorisé et consigné dans AI_CONTROL/09_DECISIONS/APPROVALS.md.
- PR #266 vers main reste ouverte et hors intervention ; aucune fusion ni déploiement n'est autorisé.

## Changements réalisés sur la branche dédiée

- Le formulaire principal est réduit au nom, objectif, image, texte et destination ; les autres paramètres sont dans « Options avancées » repliées.
- Sélecteur de fichier natif avec aperçu local ; formats JPEG/PNG/WebP, 2 Mo maximum.
- Le serveur utilise storeDataUrl et le stockage PostgreSQL existant ; validation réelle du type et du contenu conservée ; aucune migration.
- Les images de campagnes en attente sont lisibles par leur propriétaire et le personnel habilité ; elles ne deviennent publiques qu'après passage effectif de la campagne à ACTIVE.
- Le formulaire de correction permet de remplacer le visuel ; le visuel existant est conservé en l'absence de nouveau fichier.
- Tests ajoutés pour le stockage et le rejet d'un faux format, plus assertions de l'interface simplifiée.

## Validation

- Revue du code et des SHA effectuée sur les fichiers touchés.
- Tests locaux non exécutés via cet environnement ; CI GitHub à déclencher et vérifier après ouverture de PR.
- Aucun déploiement, aucune opération Render/Neon/production, aucun paiement ni activation commerciale.

## Prochaine action

Relire le diff, ouvrir une PR vers Nouvelle/Conception_de_sponsoring, puis vérifier les contrôles CI. La fusion reste à la main du propriétaire.
