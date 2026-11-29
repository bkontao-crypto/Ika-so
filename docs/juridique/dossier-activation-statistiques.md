# Dossier pour le juriste — activer les statistiques d'usage d'Ika So

> **Statut : PROJET, à faire relire par un juriste malien avant toute activation.** Rédigé le 6 novembre 2026 par l'assistant de développement, qui **n'est pas juriste**. Les articles de loi cités viennent de la note de cadrage `note-cadre-juridique-mali.md` (loi n° 2013-015 du 21 mai 2013, modifiée en 2017). Une vérification en ligne du 6 novembre 2026 confirme l'existence de cette loi, de l'APDP et de ses mises en demeure pour défaut de formalités déclaratives ; ces sources sont des sites d'actualité et de synthèse (fiabilité moyenne), **pas le texte officiel**.
> Légende : ✅ fait dans le logiciel · ⬜ à faire · ⛔ avis du juriste nécessaire.

> **Mise à jour du 27 novembre 2026 — déclaration du propriétaire :**
> « Le site IKA SÔ est en cours de développement. À ce stade, je n’apporte aucune garantie sur sa conformité juridique ou réglementaire. Une fois le développement terminé et avant le lancement, je produirai les différents documents juridiques nécessaires à l’activation de toutes les fonctionnalités soumises à une loi ou à une obligation juridique. »
>
> **État technique remis à jour le 28 novembre 2026** (résumé, section 2, points 1, 2 et 8 de la section 7, section 8). La collecte est **active par défaut** : choix confirmé par le propriétaire pour le développement, à revoir avant lancement. Les questions au juriste et les textes proposés (sections 3 à 6) restent des projets, **à confronter à la section 2** avant tout usage. Voir `docs/audit/AUDIT_ANALYTICS_2026-11-27.md`.

## 1. Résumé
Ika So mesure l'usage de la plateforme (pages vues, vues d'annonces, contacts, inscriptions…) pour piloter l'activité et lutter contre les abus. Le logiciel connaît 25 types d'événements. Avant le lancement, il faut décider : (1) si les actions d'un compte connecté peuvent y être rattachées, et avec quel accord ; (2) ce qui est permis pour les visiteurs non connectés ; (3) les durées de conservation ; (4) la formalité auprès de l'APDP ; (5) les textes à publier. Tant que ce n'est pas décidé, ce qui n'est pas autorisé devra être désactivé avant l'ouverture au public.

## 2. Ce que le logiciel fait aujourd'hui (lu dans le code)
| Sujet | État |
|---|---|
| Interrupteur | **Allumé par défaut.** Arrêt par la variable `ANALYTICS_ENABLED=false` chez l'hébergeur, ou par le réglage en base `analytics_enabled = false` (interrupteur du Centre des activations ; prise en compte sous 60 s environ). Éteint : aucune écriture. |
| Types d'événements (25) | La liste de référence est `EVENT_TYPES` dans `server/lib/analytics-events.js` (pages vues, annonces, contacts, favoris, commentaires, messages, comptes, signalements, paiements, Premium, durée de consultation) |
| Contenu d'un événement | Type, date et heure, identifiant du compte seulement avec « Collecte de mes données », annonce ou annonceur concerné, page normalisée (identifiants remplacés par `:id`, page inconnue notée `/autre`), classe d'appareil, robot oui/non, classe d'origine, quelques précisions à liste fermée |
| Jamais enregistré dans un événement | Adresse IP, cookie, adresse de la page d'origine, texte saisi, mot de passe, numéro de téléphone, position GPS. Les chemins enregistrés **avant** la normalisation ne sont pas réécrits. |
| Choix « Statistiques » (appareil) | Bloque, dans le navigateur, l'envoi des pages vues et de la durée de consultation. Il **ne bloque pas** les actions comptées par le serveur. Le serveur ne reçoit pas de preuve de ce choix. |
| « Collecte de mes données » (compte) | Décide seulement du rattachement au compte. Acceptée à l'inscription par « Continuer », modifiable dans le profil ; la retirer enlève l'identifiant des actions passées. |
| Inscription | Un seul bouton, « Continuer » (le bouton « Refuser » a été retiré). Il accepte sur l'appareil toutes les catégories **sauf si un choix valide y est déjà enregistré** : ce choix est alors conservé. ⛔ à examiner par le juriste |
| Version de texte enregistrée | `stats-2026-11-06-provisoire` ; ne correspond pas à une version identifiée de la fenêtre actuelle ⛔ |
| « Ne pas suivre » / GPC | Respectés : aucun événement si le navigateur l'envoie |
| Chiffres gonflables | Envois identiques du navigateur ignorés pendant 10 s (mémoire du serveur seulement, à partir de l'adresse IP et du navigateur, non enregistrés ici) ; durée ignorée pour une annonce inexistante. Cela limite sans empêcher toute manipulation. Deux personnes derrière la même adresse et le même navigateur, sur la même page en moins de 10 s, comptent pour une. |
| Droits des personnes | Export des événements du compte (limité aux 5 000 plus récents) ; suppression du compte : ses événements sont effacés |
| Écrans qui lisent les événements | Observatoire, centre annonceur, centre Utilisateurs, statistiques ; contrôle d'accès et journal à vérifier écran par écran ⬜ |
| Conservation | Commande **manuelle** `scripts/purge-analytics.mjs` (simulation par défaut, durée obligatoire). **Aucune durée appliquée automatiquement** ; durée à valider ⛔ |

## 3. Questions au juriste (par ordre d'importance)
1. ⛔ **Base du traitement pour les personnes connectées.** Le consentement exprès existe déjà à l'inscription (art. 3(3)), mais il porte sur le compte et la politique de confidentialité. Le comptage des actions d'un compte (statistiques, lutte contre la fraude) peut-il s'appuyer sur ce consentement et l'information (art. 15-16), ou faut-il un consentement distinct, facultatif et refusable sans conséquence ? *Recommandation du développeur : prévoir la case distincte « statistiques », refusable, tant que vous n'avez pas tranché.*
2. ⛔ **Visiteurs non connectés.** L'événement anonyme (sans identifiant) est-il hors du champ de la loi, ou faut-il tout de même un bandeau ? *Recommandation : bandeau avec « Accepter » et « Refuser » de même visibilité ; refus = comptage sans identifiant seulement.*
3. ⛔ **Signal « Ne pas suivre » et GPC** : faut-il les respecter ? (Le logiciel les respecte, par prudence.)
4. ⛔ **Durées de conservation** (section 4) : valider ou corriger.
5. ⛔ **Formalité auprès de l'APDP** : le traitement « statistiques d'usage » est-il couvert par la déclaration déjà prévue (plan de conformité, ligne 2) ou exige-t-il une déclaration distincte ? Quel délai, avant l'activation ?
6. ⛔ **Transfert hors du Mali** (art. 11, 31) : les événements sont stockés dans la même base que le reste. Même régime que le plan de conformité, ligne 3 (bloquant déjà).
7. ⛔ **Pays du visiteur.** Pour une répartition par pays, il faudrait une localisation approximative à partir de l'adresse IP (non conservée). Est-ce admissible, avec quelle information ? *Aujourd'hui : non collecté.*
8. ⛔ **Accès du personnel** aux statistiques individuelles (par annonceur ou par compte) : conditions, traçabilité (prévue : chaque consultation sensible est journalisée).
9. ⛔ **Lutte contre la fraude** (doublons, pics artificiels, comptes multiples) : base juridique distincte des statistiques commerciales ? Durée spécifique ?
10. ⛔ **Mineurs** : le service est réservé aux 18 ans et plus ; confirmer qu'aucune mesure supplémentaire n'est nécessaire.

## 4. Durées de conservation proposées (décision D-3, option A « équilibrée »)
| Donnée | Durée proposée | Alternatives (D-3) |
|---|---|---|
| Événements bruts (et sessions, quand elles existeront) | **12 mois** | B : 6 mois · C : 24 mois |
| Chiffres agrégés (sans identifiant de personne) | **5 ans** | B : 3 ans · C : 10 ans |
| Journal d'audit des actions de l'équipe | **5 ans** (aujourd'hui 36 mois dans la politique : à harmoniser ⛔) | B : 3 ans · C : 10 ans |
| Événements d'un compte supprimé | **Effacés avec le compte** ✅ | — |
Purge : par lots, tracée, commande manuelle d'abord (comme le nettoyage existant), jamais de minuterie sans votre accord ⬜.

## 5. Texte proposé — à ajouter à la politique de confidentialité **au moment de l'activation**
> ⛔ Ne pas publier avant validation. Aujourd'hui la politique publiée dit encore, à raison, qu'il n'y a pas d'analytique : ne la modifier qu'à l'activation.

**Statistiques d'usage.** Pour savoir comment Ika So est utilisé et pour détecter les abus, nous comptons certaines actions : inscription, connexion, consultation d'une annonce, ajout aux favoris, clic sur « Appeler » ou « WhatsApp », commentaire, signalement, message, demande de visite.
- **Ce que nous enregistrons :** le type d'action, la date et l'heure, l'annonce ou l'annonceur concerné, le type d'appareil (téléphone, tablette, ordinateur) et la provenance générale (par exemple « moteur de recherche »). Si vous êtes connecté, l'action est rattachée à votre compte. [⛔ à ajuster selon la réponse à la question 1]
- **Ce que nous n'enregistrons pas :** votre adresse IP, vos messages ou textes saisis, votre numéro de téléphone, votre position, ni aucun cookie de suivi. Aucun service de statistiques extérieur n'est utilisé.
- **Pourquoi :** mesurer l'activité de la plateforme, améliorer le service et détecter les comportements abusifs. Nous ne vendons ni ne cédons ces données.
- **Qui y a accès :** l'équipe d'administration autorisée ; la consultation de données individuelles est enregistrée.
- **Combien de temps :** 12 mois pour le détail de chaque action ; 5 ans pour des chiffres globaux qui ne permettent pas de vous identifier. [⛔ durées à valider]
- **Votre choix :** vous pouvez refuser les statistiques [bandeau / réglage du profil]. Votre navigateur peut aussi envoyer « Ne pas suivre » : nous le respectons. Refuser n'a aucune conséquence sur votre usage du service.
- **Vos droits :** accès (le détail de vos actions est inclus dans « Télécharger mes données »), suppression (effacé avec votre compte), opposition, recours auprès de l'APDP.

## 6. Textes proposés pour le consentement
**Bandeau (visiteur, première visite) — deux boutons identiques en taille et en importance :**
> **Ika So compte certaines actions pour s'améliorer.** Nous n'enregistrons ni votre adresse IP ni vos messages, et nous n'utilisons aucun service extérieur. [En savoir plus]
> [ Refuser ]  [ Accepter ]
> *Refuser ne change rien à votre usage. Vous pouvez changer d'avis dans « Mon profil ».*

**Réglage dans « Mon profil » (compte connecté) :**
> ☐ J'autorise Ika So à rattacher mes actions (annonces vues, favoris, contacts) à mon compte pour produire des statistiques. *Facultatif, non précoché, modifiable à tout moment.*

Règles techniques en place : case non précochée ; date et version du texte enregistrées (migration 027) ; refus ou absence de choix = comptage sans identifiant ; refus ultérieur = identifiant retiré des actions passées ; aucun écran bloqué.

## 7. Liste de contrôle technique avant activation
| # | Point | État |
|---|---|---|
| 1 | Décider de l'état de la collecte au lancement (aujourd'hui allumée par défaut) | ⬜ |
| 2 | « Ne pas suivre » / GPC respectés | ✅ |
| 3 | Aucune IP, cookie, texte saisi ou page d'origine dans les événements (test automatique) | ✅ |
| 4 | Export et suppression couvrent les événements d'un compte (test automatique) | ✅ |
| 5 | Essai sur PostgreSQL des migrations 021 à 026 et de l'insertion des événements | ⬜ **bloquant** |
| 6 | Réglage du profil écrit (texte provisoire), date + version du choix enregistrées ; **texte final du juriste à reporter** ; bandeau visiteur seulement si des identifiants de visiteur sont ajoutés | 🟡 |
| 7 | Les événements d'un compte sans accord ne sont pas rattachés au compte (test automatique) | ✅ |
| 8 | Purge de rétention (commande manuelle, simulation d'abord) ; durée à valider | 🟡 |
| 9 | Contrôle d'accès et journal de consultation des statistiques individuelles | ⬜ |
| 10 | Politique de confidentialité mise à jour (section 5) et plan de conformité à jour | ⬜ après avis |
| 11 | Formalité APDP effectuée | ⛔ |
| 12 | Essai de restauration des sauvegardes (plan de conformité, ligne 18) | ⬜ |

## 8. Avant le lancement, arrêt et retour arrière
1. Avis écrit du juriste ; formalité APDP ; textes validés ; points ouverts de la section 7 traités. Désactiver ce qui n'est pas autorisé.
2. Sauvegarde vérifiée (`scripts/backup.sh`) avant publication des textes ou toute purge.
3. La date de début de collecte (`analytics_start_date`) est à renseigner à la main : le logiciel ne l'écrit pas.
4. **Arrêt à tout moment** : interrupteur du Centre des activations, ou `ANALYTICS_ENABLED=false` chez l'hébergeur (redémarrage). Effacement des anciennes lignes : `node scripts/purge-analytics.mjs --mois=N` (simulation), puis avec `--apply --confirm=PURGER`. Effacement complet : `scripts/rollback/023_evenements_sessions_down.sql` (⚠ supprime tout ce qui a été collecté).
