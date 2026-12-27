# Migrations

Ce dossier contient **toutes** les migrations de schéma de la base PostgreSQL. Elles sont
appliquées automatiquement au démarrage du serveur (`server/index.js` → `await migrate(db)`)
et par `npm run migrate`.

## Convention de nommage

```
NNN_description_en_snake_case.sql
```

- `NNN` : numéro sur **3 chiffres**, zéro-paddé (`001`, `042`, `134`).
- `description` : minuscules, mots séparés par `_`, sans accent ni espace.
- Extension `.sql` obligatoire (seuls les `.sql` sont lus).

Exemples : `025_permissions.sql`, `117_security_p0_lock_financial_permissions.sql`,
`134_commentaires_tables_orphelines.sql`.

## Ordre d'application

`server/migrate.js` trie les fichiers **par nom** (`localeCompare`) et applique ceux qui ne
figurent pas encore dans la table `_migrations`. Conséquences :

- le numéro doit être **strictement croissant** par rapport à la dernière migration ;
- un fichier déjà appliqué n'est **jamais** rejoué, même si son contenu change ;
- chaque fichier s'exécute dans **une seule transaction** (tout ou rien), sous un verrou
  consultatif (`pg_advisory_xact_lock(727001)`) qui empêche deux instances de migrer en même temps.

## Règles à respecter

1. **Ne jamais renommer ni modifier une migration déjà appliquée.** Le nom est la clé dans
   `_migrations` ; le renommer la ferait rejouer, le modifier n'aurait aucun effet en production.
2. **Ne jamais renuméroter** pour « boucher un trou ». Voir la section suivante.
3. **Idempotence** : préférer `create table if not exists`, `add column if not exists`,
   `insert … on conflict do nothing`. Une migration doit pouvoir être relancée sans erreur.
4. **Additive par défaut** : ajouter des tables/colonnes plutôt que d'en supprimer. Une
   suppression de données doit être justifiée et documentée en tête de fichier.
5. **Un retour arrière** dans `scripts/rollback/NNN_description_down.sql` pour toute migration
   à partir de `017` (voir `scripts/rollback/LISEZ-MOI.md`). Le test
   `test/rollback-scripts.test.js` vérifie leur présence et leur forme.
6. **Commentaire d'en-tête** : but de la migration, caractère additif ou non, et chemin du
   script de retour arrière.

## Le saut de numérotation 125 → 131

Il n'existe **aucune** migration portant les numéros **125 à 130**. La suite réelle est :

```
124_plafond_delegations_premium.sql
132_moderation_audit_append_only.sql
133_notification_outbox_quotas.sql
134_commentaires_tables_orphelines.sql
```

Ce trou provient de migrations retirées lors d'une réorganisation de branche. Il est
**sans effet** : `migrate.js` trie par nom et ne s'attend à aucune continuité numérique.
**Ne pas renuméroter** `132`+ pour combler le trou : cela créerait un doublon de nom dans
`_migrations` et empêcherait l'application sur les bases existantes.

## Vérifier l'état

```bash
# migrations appliquées
psql "$DATABASE_URL" -c "select name, applied_at from _migrations order by name"

# appliquer celles qui manquent
npm run migrate
```

## Retours arrière

Les scripts de `scripts/rollback/` ne sont **jamais** lancés automatiquement. Ils s'exécutent
manuellement, du plus récent au plus ancien, après sauvegarde. Détails et dépendances :
`scripts/rollback/LISEZ-MOI.md`.


## Migration 147 — événements de campagnes sponsorisées

- `147_campaign_events.sql` ajoute le journal pseudonymisé des clics (lien, téléphone, WhatsApp), des contacts initiés attribués, des messages internes réellement envoyés et les dimensions géographiques aux impressions existantes.
- Le rollback correspondant est `scripts/rollback/147_campaign_events_down.sql`.
- Migration additive ; aucune campagne, commande ou donnée existante n'est supprimée.
- Le fichier 147 est préparé sur la branche `Nouvelle/Conception_de_sponsoring`. Son application sur une base Supabase/production n'a pas été vérifiée ni déclenchée dans le cadre de cette tâche.

## Migration 148 — reprise après modération d'une campagne

- `148_campaign_moderation_auto_resume.sql` ajoute la cause de pause `CAMPAIGN_REVIEW` et les événements `PAUSED_CAMPAIGN_REVIEW` / `RESUMED_CAMPAIGN_REVIEW`.
- Une campagne déjà payée et suspendue pendant sa révision reprend automatiquement après approbation, uniquement si la commande est encore payée/activée, la période n'est pas échue et l'annonce liée reste publiable.
- Si l'annonce liée n'est pas publiable, la pause est reclassée en `LISTING_REVIEW` ou `LISTING_EXPIRED` pour laisser la reprise automatique existante agir après son rétablissement.
- Le rollback est `scripts/rollback/148_campaign_moderation_auto_resume_down.sql` et refuse si des campagnes ou événements utilisent encore cette cause.
- Migration préparée sur `Nouvelle/Conception_de_sponsoring`, non exécutée ; état appliqué sur la nouvelle Supabase non vérifié.

## Migration 149 — mise en avant professionnelle payante

- `149_professional_partner_boost.sql` ajoute une échéance dédiée à la mise en avant d'un profil professionnel certifié et crée une formule de 7 jours, inactive par défaut.
- Le tarif est volontairement nul tant que le Superadmin ne l'a pas défini ; la validation commerciale interdit d'activer cette formule avec un montant nul.
- Le parcours existant `partnerBoostCard` permet au professionnel éligible de consulter les formules, créer une commande et démarrer le paiement. La diffusion ne commence qu'après confirmation du paiement.
- La mise en avant professionnelle est distincte de la mise à la une d'une annonce ; elle est prioritaire dans l'annuaire et apparaît dans l'emplacement « Partenaires boostés ».
- Le rollback protégé est `scripts/rollback/149_professional_partner_boost_down.sql`. Il refuse si une mise en avant ou une commande correspondante existe.
- Migration préparée sur `Nouvelle/Conception_de_sponsoring`, non exécutée ; l'état appliqué sur Supabase n'est pas vérifié.

## Migration 150 — pause et reprise des campagnes lors d'une sanction annonceur

- `150_campaign_account_sanction_pause.sql` autorise la cause de pause `ACCOUNT_RESTRICTED` et les événements `PAUSED_ACCOUNT_RESTRICTED` / `RESUMED_ACCOUNT_RESTORED`.
- Lorsqu'un compte annonceur est restreint ou banni, les campagnes sponsorisées payées en cours de diffusion sont mises en pause dans la même transaction que la sanction. Les pauses manuelles ou de révision déjà en cours ne sont pas écrasées.
- À la levée de la sanction, les campagnes dont l'annonce liée est toujours publiable reprennent automatiquement ; `ends_at` et `paused_duration_ms` sont ajustés de toute la durée de suspension. Si l'annonce est cachée ou expirée, la campagne reste en pause avec le motif de disponibilité correspondant.
- Une approbation de modération ne peut pas relancer une campagne pendant que son annonceur est sanctionné. La reprise manuelle est également bloquée tant que le compte reste restreint.
- Le rollback protégé est `scripts/rollback/150_campaign_account_sanction_pause_down.sql`. Il refuse si une campagne ou un événement utilise la nouvelle cause.
- Migration préparée sur `Nouvelle/Conception_de_sponsoring`, non exécutée ; l'état appliqué sur Supabase n'est pas vérifié.


## Migration 151 — stockage objet privé des médias de campagne

- `151_campaign_media_object_storage.sql` ajoute les métadonnées de stockage objet à `stored_files` et rend le BYTEA nullable uniquement pour les objets Supabase ; les lignes historiques restent `storage_provider='postgres'` et leurs binaires ne sont pas déplacés.
- Les nouveaux visuels de campagne utilisent Supabase Storage lorsque `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` sont configurées ensemble ; sinon le stockage PostgreSQL historique reste le repli de transition.
- Le bucket attendu par défaut est `ika-so-media`, **privé**. Il doit être créé dans Supabase Storage avant l'activation. La clé service-role ne doit jamais être exposée au navigateur ni dans les journaux.
- La route média continue de vérifier en base les références publiques/privées avant de télécharger le binaire avec la clé serveur ; aucun lien public direct ni URL signée n'est renvoyé au client.
- Le rollback protégé `scripts/rollback/151_campaign_media_object_storage_down.sql` refuse si une ligne utilise encore Supabase Storage et ne supprime aucun objet.
- Migration préparée sur `Nouvelle/Conception_de_sponsoring`, **non exécutée**. Vérifier l'état appliqué sur la nouvelle Supabase avant tout déploiement.
