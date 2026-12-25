# Matrice des droits — Étape 1 (v0.3, actualisée le 03/12/2026)

**Matrice actualisée selon Option A et EXEC-001.** Les permissions nommées sont contrôlées côté serveur ; le rôle ADMIN ne reçoit plus automatiquement les permissions administratives sensibles. Refus par défaut ; masquer un bouton n'est pas une sécurité ; chaque action sensible est journalisée.

"sur délégation" = le titulaire du compte principal (ou le Superadmin pour un admin) l'a explicitement accordé.

## 1. Rôles et capacités

| Capacité | Visiteur | Membre | Annonceur approuvé | Annonceur Premium certifié | Collaborateur délégué | Modérateur | Admin | Superadmin |
|---|---|---|---|---|---|---|---|---|
| Consulter annonces, carte, annuaire, profils | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Favoris, recherches sauvegardées, avis, signalements | — | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Messagerie et demandes de visite | — | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Demander le statut d'annonceur | — | ✔ | — | — | — | — | — | — |
| Publier / modifier mes annonces | — | — | ✔ | ✔ | sur délégation | — | — | — |
| Mes biens (patrimoine, documents, collaborateurs) | — | — | ✔ | ✔ | sur délégation | — | — | — |
| Centre Premium (statistiques, campagnes) | — | — | — | ✔ | sur délégation | — | — | — |
| Espace Pro / CRM (prospects, pipeline, équipe) | — | — | agence vérifiée | ✔ | sur délégation | — | — | — |
| Modérer annonces, contenus, documents | — | — | — | — | — | ✔ | sur délégation moderation | ✔ |
| Restreindre ou bloquer un compte | — | — | — | — | — | restreindre | sur délégation moderation + permission account.ban pour bloquer | ✔ |
| Examiner les dossiers d'agence / étapes de badge | — | — | — | — | — | — | sur délégation agencies/trust + permission trust.agency_badge | ✔ |
| Décider Premium et décision finale Badge Étoile | — | — | — | — | — | — | — | ✔ |
| Console d'administration (/admin) | — | — | — | — | — | ✔ | ✔ | ✔ |
| Owner Center — modules délégables | — | — | — | — | — | — | sur attribution | ✔ |
| Owner Center — modules sensibles (sauvegardes, offres, marque, légal, réglages) | — | — | — | — | — | — | — | ✔ |
| Attribuer rôles et permissions | — | — | — | — | — | — | — | ✔ |

## 2. Owner Center — module par module (DEC-003 approuvée)

Un admin n'accède à un module « delegable » que si le Superadmin le lui a attribué. Les modules « superadmin » ne sont jamais délégables. Modérateurs et utilisateurs : aucun accès à l'Owner Center. Refus par défaut, contrôlé côté serveur.

| Module (segment de route) | Libellé | Accès | Raison |
|---|---|---|---|
| `dashboard` | Tableau de bord | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `overview` | Vue d'ensemble | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `activity` | Activité | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `charts` | Graphiques | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `trends` | Tendances | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `regions` | Régions (lecture) | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `report` | Rapports | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `report.pdf` | Rapport PDF | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `activations` | Centre des activations | Réservé au Superadmin | Allume ou coupe des fonctions du site (paiement, collecte, modules) ; réservé au Superadmin. |
| `insights` | Statistiques par écran (lecture) | Délégable | Chaque administrateur ne reçoit que les chiffres des écrans qui lui sont délégués ; aucun nom. |
| `audience` | Clients & prospects (lecture) | Réservé au Superadmin | Classe des membres nommés selon leur intérêt ; réservé au Superadmin. |
| `preferences` | Préférences d’affichage | Délégable | Chacun ne lit et n’écrit que ses propres réglages d’écran. |
| `today` | À faire aujourd’hui (lecture) | Délégable | Chaque bloc n’apparaît que si son module est attribué. |
| `exports` | Journal des exports de tableaux | Réservé au Superadmin | L’export CSV est réservé au Superadmin et inscrit au journal. |
| `digest` | Résumé hebdomadaire par e-mail | Réservé au Superadmin | Règle un envoi d’e-mail avec les chiffres de toute la plateforme. |
| `observatory` | Observatoire du site (lecture) | Réservé au Superadmin | Réunit audience, sécurité et revenus sur une seule page ; réservé au Superadmin. |
| `premium-funnel` | Entonnoir Premium (lecture) | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `subscriptions` | Abonnements (lecture) | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `monitoring` | Surveillance | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `health` | État du service | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `agencies` | Agences (lecture) | Délégable à un admin | Lecture de chiffres ; aucune action sensible. |
| `crm` | CRM | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `pipeline` | Pipeline de prospects | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `visits` | Visites | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `complaints` | Réclamations | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `incidents` | Incidents | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `marketing` | Marketing | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `campaigns` | Campagnes | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `newsletters` | Newsletters | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `broadcast` | Diffusion de messages | Délégable à un admin | Opérations courantes de relation client ; chaque action est journalisée. |
| `categories` | Catégories | Délégable à un admin | Référentiels : erreur visible mais réversible ; historique conservé. |
| `places` | Lieux | Délégable à un admin | Référentiels : erreur visible mais réversible ; historique conservé. |
| `zones` | Quartiers et zones | Délégable à un admin | Référentiels : erreur visible mais réversible ; historique conservé. |
| `languages` | Langues | Délégable à un admin | Référentiels : erreur visible mais réversible ; historique conservé. |
| `redirects` | Redirections | Délégable à un admin | Référentiels : erreur visible mais réversible ; historique conservé. |
| `listings.csv` | Export des annonces | Délégable à un admin | Export contenant des données personnelles : motif obligatoire et consultation journalisée. |
| `listings.pdf` | Export des annonces (PDF) | Délégable à un admin | Même contenu et mêmes règles que l'export CSV des annonces : motif obligatoire et consultation journalisée. |
| `export.csv` | Export de données | Délégable à un admin | Export contenant des données personnelles : motif obligatoire et consultation journalisée. |
| `backup` | Sauvegarde manuelle | **Superadmin seul** | Données complètes de la plateforme. |
| `backups` | Sauvegardes | **Superadmin seul** | Données complètes de la plateforme. |
| `restores` | Restaurations | **Superadmin seul** | Peut écraser les données de production. |
| `offers` | Offres et tarifs | **Superadmin seul** | Effet financier direct. |
| `settings` | Réglages de la plateforme | **Superadmin seul** | Modifie le comportement global. |
| `logo` | Logos et marque | **Superadmin seul** | Identité de la plateforme. |
| `legal` | Pages légales | **Superadmin seul** | Engagement juridique. |
| `seo` | Référencement | **Superadmin seul** | Visibilité publique de toute la plateforme. |
| `ai` | Assistance IA | **Superadmin seul** | Aide à la rédaction : à cadrer avant délégation. |
| `security-log` | Journal de sécurité | **Superadmin seul** | Contient des traces de sécurité sensibles. |
| `countries` | Pays | **Superadmin seul** | Active un pays entier de la plateforme. |

**35 segments de routes délégables, 17 réservés au Superadmin** (total 52 = inventaire des segments Owner Center). **Référence des clés de délégation :** DEC-003 conserve 28 modules Owner Center dans `DELEGABLE_MODULES`. Les deux clés `alerts` (alertes programmées) et `rules` (lecture des conditions officielles) sont des modules de pages staff hors Owner Center ajoutés sous EXEC-001 ; le jeu partagé de délégation contient donc 30 clés. Le JSON `matrice-owner-center.json` est un inventaire de segments de routes (52 entrées), pas une liste exhaustive de droits accordables.

### Permissions ADMIN : octroi explicite obligatoire (Option A)
Le rôle ADMIN hérite uniquement des permissions de modération de base. Les permissions suivantes ne sont plus implicites et doivent être accordées individuellement par SUPERADMIN au personnel autorisé, en plus du module requis lorsque la route en possède un : `trust.agency_badge`, `trust.badge_remove`, `trust.blacklist`, `account.ban`, `audit.read`, `analytics.read`, `contenu.gerer`. Les permissions financières non délégables, `owner.stats` et les décisions Premium restent SUPERADMIN-only. Migration 118 préparée avec rollback ; non exécutée sur une base réelle.

### Modules staff hors Owner Center
- `alerts` — Alertes programmées : délégation ADMIN dédiée, distincte de `moderation`; modification des plans globaux réservée au SUPERADMIN.
- `rules` — Conditions officielles : lecture ADMIN sur délégation ; modification réservée au SUPERADMIN.
- MODERATOR n'accède pas au shell Owner Center ; il conserve les routes de modération autorisées via le module `moderation` hors de ce shell.

## 3. Tests exigés à l'étape 3
Pour chaque route `/staff/*` et `/staff/owner/*` : USER refusé (403) ; MODERATOR refusé sur toutes les routes Owner Center et les modules hors de son périmètre, mais autorisé sur les routes de modération expressément prévues ; ADMIN sans module ou permission requis refusé ; ADMIN avec la délégation et l'octroi exacts autorisé ; SUPERADMIN autorisé. Toute action sensible est journalisée.


## 4. Accès effectif aux modules Owner Center délégués

La délégation d'un module est nécessaire mais ne remplace pas la permission métier :
- Lectures statistiques, tableaux, rapports, CRM, funnel Premium, régions, abonnements, tendances, graphiques, marketing, monitoring, santé et agences : `analytics.read` + module correspondant.
- Journal, connexions, traçage et exports d'activité : `audit.read` + module `activity`.
- Écriture pipeline et campagnes : `contenu.gerer` + module `pipeline` ou `campaigns`.
- Réclamations, visites et incidents : `moderation.review` + module correspondant.
- Le tableau de bord masque son flux d'événements sans `audit.read`.
- Les réglages globaux, pondérations, offres, sauvegardes/restaurations, journal de sécurité et opérations financières restent réservés au SUPERADMIN (`owner.stats` ou permission financière non délégable).
