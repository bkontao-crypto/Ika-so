# TASK-021 — Centre de contrôle Superadmin : activation hybride des modules

- Date de décision : 2026-12-02
- Décision du propriétaire : **approche C — modèle hybride**
- Statut : **EN COURS — implémentation ciblée et vérifications**
- Autorisation : autorisation initiale documentaire du 2026-12-02 remplacée le 2026-12-04 par la directive explicite du propriétaire : implémentation applicative ciblée, tests et préparation d'une PR autorisés sur la branche existante. Fusion, déploiement, production, SQL/migrations et activation commerciale restent exclus.
- Branche documentaire de cette livraison : `docs/task-021-fiches-instruction` (branche créée depuis `main`; aucun merge).

## 1. Objectif

Simplifier le Centre de contrôle Superadmin afin que l'administrateur ne soit pas obligé de manipuler une longue série d'interrupteurs techniques pour rendre un module fonctionnel. Le pilotage doit être compréhensible, progressif et sûr, sans masquer les dépendances réelles ni activer involontairement une fonction commerciale.

## 2. Décision validée

Le modèle hybride comporte trois niveaux :

1. **Commande principale du module** : un seul contrôle visible pour demander l'activation ou la désactivation du module.
2. **Configuration automatique** : les sous-fonctions indispensables et les valeurs sûres sont gérées par le système, sans exposer un interrupteur indépendant pour chaque élément interne.
3. **Assistant guidé conditionnel** : il apparaît uniquement lorsqu'une intervention est réellement nécessaire, par exemple pour renseigner ou vérifier un fournisseur SMS/e-mail/paiement, des identifiants, des quotas ou une configuration externe.

La simplicité de l'écran ne doit jamais signifier une activation aveugle : les prérequis doivent être contrôlés avant l'activation effective.

## 3. Comportement fonctionnel attendu

### 3.1 États visibles

Chaque module doit présenter un état compréhensible, calculé à partir de son activation et de ses prérequis :

- **Désactivé** : le module n'est pas activé.
- **Configuration requise** : une ou plusieurs informations indispensables manquent.
- **Prêt à fonctionner** : activation demandée, prérequis vérifiés et service disponible selon les contrôles réellement exécutés.
- **Indisponible / erreur** : un service ou une dépendance précédemment configuré ne répond plus ou a échoué à la vérification.
- **Bloqué par une dépendance** : un prérequis obligatoire est désactivé ou non satisfait.

Les libellés et les contrôles techniques définitifs seront confirmés pendant l'audit et la conception détaillée. Ne pas afficher « prêt » sur la seule base d'une clé présente : vérifier le contrôle réellement possible et distinguer « configuration enregistrée » de « service testé ».

### 3.2 Parcours d'activation

1. Le Superadmin ouvre la fiche du module et lit sa fonction, ses conséquences et ses dépendances.
2. Il actionne la commande principale.
3. Le système effectue un contrôle préalable des dépendances, permissions, paramètres requis et disponibilité des services externes lorsque le contrôle est possible.
4. Si aucune intervention n'est requise, le système applique les réglages internes sûrs et active le module.
5. Si une information manque, le module reste inactif et l'assistant guidé demande uniquement les informations manquantes.
6. Après configuration, un contrôle est relancé ; l'activation n'est confirmée qu'après validation.
7. Toute erreur est expliquée sans laisser le module dans un état partiellement activé.

### 3.3 Désactivation

Avant une désactivation ayant des effets sur d'autres modules ou des opérations en cours, afficher les conséquences. Les règles de cascade, de suspension ou de conservation des données ne doivent pas être inventées : elles seront déterminées module par module après analyse des règles métier et des dépendances existantes.

### 3.4 Séparation impérative des commandes

- **Activation technique d'un module** et **activation commerciale/monétisation** sont deux décisions distinctes.
- Une activation technique ne doit jamais activer automatiquement une offre payante, une facturation, un abonnement, un sponsoring, un paiement réel ou une commission.
- Les interrupteurs commerciaux restent OFF par défaut selon le dernier état de suivi connu ; toute évolution exige une décision séparée du propriétaire.
- Aucun secret (clé API, mot de passe, jeton) ne doit être affiché dans les fiches de module, les journaux ou les messages d'erreur.

## 4. Principes de conception et de sécurité

- Réutiliser les contrôles et composants existants après inventaire ; ne pas créer un second système de modules en parallèle.
- Distinguer catalogue de modules, activation globale, sous-fonctions obligatoires, options avancées, dépendances et éventuelles conditions contractuelles.
- Définir les dépendances explicitement, vérifier les cycles et refuser une activation si un prérequis obligatoire n'est pas satisfait.
- Appliquer les permissions côté serveur pour chaque lecture et action sensible ; le masquage d'un bouton ne constitue pas une protection.
- Journaliser l'acteur, le module, l'action, l'état précédent, le nouvel état, la date, le résultat et le motif utile.
- Conserver les règles existantes des rôles et des deux emplacements Superadmin ; aucune attribution de rôle ou permission implicite.
- Prévoir confirmation et message de conséquence pour les actions à fort impact.
- Garantir des opérations idempotentes et un état cohérent en cas d'échec de configuration.
- Protéger les secrets et ne jamais les renvoyer au navigateur après enregistrement.
- Ne pas modifier les règles métier, contrats, droits, paiements ou données sans arbitrage explicite.

## 5. Déroulement progressif proposé

| Étape | Travail | Livrable / preuve attendue | Autorisation actuelle |
|---|---|---|---|
| 0 | Inventorier l'existant : Owner Control Center, modules/OwnerModule, interrupteurs, routes, services, paramètres, permissions et tests | Cartographie des modules, dépendances, états, contrôles serveur et lacunes | À poursuivre dans le cadre de l'audit documentaire/statique ; aucun changement applicatif |
| 1 | Concevoir l'expérience hybride écran par écran | Maquette fonctionnelle, parcours activation/désactivation, états et messages | À soumettre au propriétaire avant développement |
| 2 | Spécifier le modèle de dépendances et les contrats d'activation | Catalogue, prérequis, valeurs sûres, contrôles, erreurs, journal d'audit | À valider avant toute modification backend |
| 3 | Développer progressivement par module prioritaire | Branche dédiée, changements ciblés, tests unitaires/API/permissions et recette | **Non autorisé à ce stade** |
| 4 | Recette et vérification | Résultats sur environnement de test, scénarios d'échec, non-régression et validation du propriétaire | Autorisation distincte requise |
| 5 | Fusion et déploiement éventuels | PR examinée, accord explicite, plan de retour arrière et contrôle post-déploiement | **Interdits sans autorisation expresse** |

## 6. Critères d'acceptation à confirmer

- Un module est pilotable par une commande principale clairement identifiée.
- Les réglages internes obligatoires ne sont pas présentés comme une multitude d'interrupteurs indépendants.
- L'assistant guidé n'apparaît que si une configuration nécessaire manque.
- Une activation échoue proprement si un prérequis obligatoire n'est pas satisfait.
- L'état affiché reflète des vérifications réelles et indique les contrôles non exécutables.
- La désactivation expose les conséquences pertinentes et ne supprime aucune donnée par défaut.
- Les actions sensibles sont autorisées côté serveur et inscrites au journal d'audit.
- Les fonctions commerciales et paiements réels restent indépendants et désactivés tant qu'ils ne sont pas autorisés.
- Les tests couvrent les rôles non autorisés, les dépendances manquantes, les erreurs de service, les activations répétées et les régressions des modules existants.
- La recette est validée par le propriétaire avant toute mise en production.

## 7. Points à éclaircir pendant l'inventaire

- Liste réelle des modules et interrupteurs déjà présents dans le Centre Superadmin.
- Différence actuelle entre modules techniques, modules contractuels et fonctionnalités commerciales.
- Services externes réellement utilisés par chaque module et possibilités de test sans secret de production.
- Modules dont la désactivation doit être immédiate, différée ou bloquée par des opérations en cours.
- État exact des interrupteurs en production : non vérifié dans cette tâche.

## 8. Journal de cette étape

- Décision C reçue du propriétaire le 2026-12-02.
- Analyse fonctionnelle et sécurité formalisée dans cette fiche.
- Suivi du backlog : TASK-021 ajouté comme cadrage documentaire en cours.
- Code applicatif modifié : **non**.
- SQL / migration : **non**.
- Tests : **non exécutés** (aucun code modifié).
- Base de production / Render / Neon : **non consultés**.
- Fusion : **non**.
- Déploiement : **non**.

## 9. Prochaine étape

Poursuivre l'inventaire statique du Centre Superadmin et des contrôles existants, puis présenter la cartographie des modules et dépendances avant de proposer une maquette. Aucun développement ne commence sans l'accord correspondant du propriétaire.


## 10. Premier inventaire statique du Centre des activations (02/12/2026)

Sources examinées : `public/js/owner/v-activations.js`, `server/services/activations.js`, `server/routes/index.js`, `server/services/owner-delegations.js`, `Important/RAPPORT_AUDIT_OWNER_CONTROL.md` et l'audit actualisé Phase 0.

### Constat vérifié dans le code consulté

- Un écran **Centre des activations** existe déjà dans l'Owner Control Center ; il est décrit comme un regroupement des interrupteurs existants, pas comme un moteur général de configuration de modules.
- Le service expose **15 interrupteurs** répartis dans 5 groupes : Modules (CRM, Premium), Communauté et annonces (Commentaires, Avis, Messagerie, Découvrir, Liens vidéo, Alertes, demande annonceur obligatoire), Paiements et badges (Paiement en ligne, Badge Étoile, WhatsApp décision Premium), Mesure et sécurité (Collecte d'audience, Journal de connexions), Services chez le visiteur (Préférences).
- Chaque ligne a un contrôle Activer/Désactiver, une explication « si désactivé », et parfois un lien vers l'écran de réglage détaillé. Une confirmation est demandée avant la bascule.
- Le service vérifie les prérequis avant certaines activations (fournisseur de paiement, configuration WhatsApp, variable d'environnement analytique). Les sous-fonctions ne sont pas encore présentées sous forme d'un parcours guidé commun.
- Le panneau fournisseurs indique uniquement si les paramètres sont présents ; le texte de l'interface précise qu'aucune clé n'est affichée et qu'aucun envoi n'est testé à cet endroit.
- L'historique de cet écran affiche les 30 dernières bascules faites depuis ce centre ; le code précise que les changements effectués sur les autres écrans n'y figurent pas.
- Le code recense **10 éléments sans interrupteur** et **2 réglages sans effet complet**. Le service indique que cette liste n'est pas garantie exhaustive.
- Les routes `GET/PUT /staff/owner/activations` délèguent la lecture et l'écriture au service `activations`, qui appelle `accounts.requireStaff(actorId, "SUPERADMIN")` pour l'aperçu et la modification. Le contrôle de rôle est donc appliqué dans le service, même si la route appelle d'abord `requireUser`.
- Les accès aux autres modules Owner sont également protégés côté serveur par `requireOwnerModule` / `ownerDelegations.canAccess`. Cette couche d'accès aux modules est distincte des interrupteurs d'activation globale et des paramètres commerciaux.

### Conséquences pour l'approche C

1. **Ne pas remplacer le Centre des activations existant.** L'approche C doit l'améliorer en réutilisant les écritures des services d'origine, comme le fait déjà `activations.js`.
2. Faire d'abord un inventaire exhaustif pour distinguer les vrais modules, les contrôles de sécurité/politique, les préférences navigateur et les options commerciales. Les 15 interrupteurs actuels ne doivent pas être renommés indistinctement « modules ».
3. Regrouper dans une fiche de module les contrôles techniques nécessaires, mais conserver séparés les contrôles qui ont une portée métier ou juridique propre (par exemple l'obligation de demande annonceur, le journal de connexions, le consentement, la collecte analytique et le paiement en ligne).
4. Ajouter l'assistant guidé seulement pour les prérequis réellement configurables ; distinguer présence de configuration, test technique et disponibilité réelle du fournisseur.
5. Clarifier le périmètre et la complétude de l'historique : les changements faits ailleurs ne sont actuellement pas affichés dans cet historique.
6. Ne pas rendre activables par ce nouvel écran les éléments recensés « sans interrupteur » avant analyse métier et validation du propriétaire.

### Limites de cet inventaire

- Lecture statique du code GitHub uniquement ; aucun écran n'a été ouvert dans un navigateur pendant cette étape.
- Aucun appel API réel, test de fournisseur, test automatisé ou contrôle de base de production n'a été effectué.
- La liste de 15 interrupteurs est celle de `server/services/activations.js` au commit consulté ; elle devra être revérifiée contre la branche de travail et les autres services avant conception finale.
- Aucun code, SQL, paramètre, service externe ou état de production n'a été modifié.


## 11. Cartographie détaillée des 15 interrupteurs et prérequis (02/12/2026)

Cette cartographie est issue de la lecture statique de `server/services/activations.js`, `server/lib/modules.js`, `server/lib/account-rules.js`, `server/lib/payment-policy.js`, `server/lib/star-badge-policy.js`, `server/lib/consent-services.js`, `server/config.js`, `server/services/analytics.js`, `server/services/owner-center.js` et des vues Owner correspondantes. Elle décrit le code consulté, pas l'état réel de la production.

| Interrupteur actuel | Nature à afficher dans le futur centre | Dépendance / contrôle identifié | Traitement recommandé dans l'approche C |
|---|---|---|---|
| CRM | Module fonctionnel | Réglage `main.modules.crm`, contrôle d'ouverture via le système de modules | Un contrôle principal « CRM » ; conserver les sous-réglages métier dans leurs écrans |
| Premium | Module / offre de compte | Réglage `main.modules.premium` ; demandes, règles et politiques Premium séparées | Contrôle principal « Premium » ; distinguer l'accès technique des décisions et ventes Premium |
| Commentaires | Fonction communautaire | `main.modules.comments` | Regrouper dans « Communauté » ; ne pas fusionner avec les règles de signalement/modération |
| Avis sur les annonceurs | Fonction communautaire | `main.modules.reviews` | Regrouper dans « Communauté » ; conserver les règles de modération indépendantes |
| Messagerie | Module fonctionnel | `main.modules.messaging` ; l'interrupteur ferme l'envoi, pas la lecture des conversations | Contrôle principal « Messagerie » ; expliquer clairement la conservation de la lecture et des données |
| Découvrir | Fonction communautaire + règle métier | `account_rules.discoverEnabled` ; autres paramètres distincts : photos, fréquence, téléphone, seuil de signalements | Présenter comme fonctionnalité avec paramètres avancés ; ne pas exposer les limites internes comme interrupteurs |
| Liens vidéo dans Découvrir | Option du module Découvrir | `account_rules.discoverVideoLinks` ; désactivée par défaut dans les règles normalisées | Option avancée dans la fiche Découvrir, pas un module autonome |
| Alertes programmées | Fonction de service | `account_rules.alertsEnabled` ; limites par compte et durée dans les mêmes règles | Contrôle principal « Alertes » ; quotas et durée dans les réglages avancés |
| Demande « Devenir annonceur » obligatoire | Règle métier d'accès à la publication | `account_rules.advertiserApplicationRequired` ; sa désactivation permet à tout compte de publier sans demande préalable | Ne pas la présenter comme un simple interrupteur de module. Garder une commande de politique séparée, avec avertissement et confirmation renforcée |
| Paiement en ligne | Fonction financière sensible | `payments_policy.onlineEnabled` ; blocage actuel si `PAYMENT_PROVIDER` est vide | Carte « Paiement en ligne » distincte de la monétisation. Assistant requis pour configurer et vérifier le fournisseur ; aucune activation réelle sans accord commercial distinct |
| Badge Étoile | Service de vérification payant ou gratuit selon sa politique | `star_badge_policy.enabled`, pièces, étapes, téléphone, prix et durée configurables | Carte « Vérification Étoile » ; assistant pour les réglages nécessaires, mais conserver les décisions de dossier dans le workflow dédié |
| WhatsApp à la décision Premium | Canal de notification externe | `account_rules.whatsappDecisionEnabled` ; présence de `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` et `WHATSAPP_TEMPLATE_PREMIUM` | Option de notification rattachée à Premium ; assistant externe et contrôle d'envoi de test à spécifier |
| Collecte d'audience | Fonction analytique / donnée personnelle | Variable `ANALYTICS_ENABLED` côté environnement ET réglage `analytics_enabled` en base ; consentement utilisateur distinct | Carte « Analytique » avec état des deux verrous et rappel du consentement ; ne jamais contourner les choix des visiteurs |
| Journal de connexions | Contrôle de sécurité et traçabilité | `security_log_enabled` en base ; état et compteurs lus par Owner Center | Carte « Sécurité » distincte des modules fonctionnels ; avertir sur la réduction de traçabilité en cas de coupure |
| Préférences visiteurs | Service de consentement côté navigateur | `consent_services.preferences.enabled` ; cache de lecture invalidé à l'enregistrement | Rattacher à « Confidentialité et consentement » ; ne pas confondre avec l'activation des cookies choisis par chaque visiteur |

### 11.1 Points techniques qui doivent influencer la conception

- Les cinq coupures `crm`, `premium`, `comments`, `reviews` et `messaging` utilisent `main.modules`. Dans `server/lib/modules.js`, une fonction est ouverte par défaut tant que sa valeur n'est pas explicitement `false`. Ne pas changer ce comportement par défaut dans le cadre de la seule refonte d'interface.
- Le contrôle Paiement en ligne vérifie actuellement la présence de `PAYMENT_PROVIDER`, pas l'authentification complète auprès du fournisseur ni un paiement de test. « Fournisseur renseigné » ne signifie donc pas « paiement testé ».
- Le contrôle WhatsApp décision Premium vérifie trois éléments de configuration, mais le centre actuel ne réalise pas d'envoi de test. Le fournisseur WhatsApp des échéances d'abonnement agence utilise un modèle distinct ; ne pas le confondre avec ce seul interrupteur.
- Les panneaux SMS, e-mail, Google, WhatsApp, paiement et Mapbox montrent actuellement la présence de certains réglages. Ils ne constituent pas une preuve de fonctionnement du service. SMS et e-mail sont des informations de configuration dans cet écran, pas des interrupteurs du lot des 15.
- La collecte analytique peut être coupée par l'environnement même si le réglage en base est actif. Les deux états doivent rester visibles ; la permission de collecte et le consentement de l'utilisateur sont des contrôles différents.
- La désactivation du journal de connexions réduit la journalisation des connexions et échecs ; elle ne doit pas être assimilée à la désactivation du journal d'audit général.
- Le Badge Étoile est distinct du Premium selon `star-badge-policy.js`. Son activation n'autorise pas à activer le paiement requis, à changer le prix ou à approuver des dossiers.
- Le réglage de personnalisation « Apparence & modules » expose CRM et Premium dans une autre interface. Il faut examiner le risque de double pilotage et définir une source d'autorité unique avant toute modification.
- L'historique de bascule actuel est limité aux 30 changements issus du Centre des activations. Il ne représente pas encore un historique unifié de toutes les modifications de paramètres.

## 12. Éléments recensés sans interrupteur et réglages sans effet complet

### 12.1 Dix éléments sans interrupteur dans le service actuel

| Élément recensé | Catégorie provisoire | Décision de conception |
|---|---|---|
| Inscription (et sa fenêtre d'acceptation globale) | Parcours critique / identité | Pas d'interrupteur global ajouté sans analyse de continuité des comptes et d'accès |
| Publication d'annonces | Parcours métier central | Politique distincte ; analyser les effets sur les brouillons, annonces programmées et comptes existants |
| Favoris | Fonction utilisateur | Pas de coupure globale proposée à ce stade |
| Visites | Fonction métier / contact | Dépendances à cartographier avec demandes de visite et notifications |
| Abonnements aux annonceurs | Engagement / réseau social | Distinguer suivre un profil et souscrire à une offre commerciale |
| Réclamations | Support et protection utilisateur | Ne pas désactiver sans solution de remplacement pour les utilisateurs |
| Partenaires | Fonction commerciale / réseau | Clarifier le périmètre exact et les droits de gestion |
| Import d'annonces | Outil d'administration | Contrôle de rôle et sécurité des imports à auditer avant toute commande |
| Demandes de mise à la une | Workflow de demande / modération | Distinguer demande gratuite, décision de modération et offre commerciale sponsorisée |
| Sauvegarde automatique et contrôle des incidents | Infrastructure / continuité | Ne pas ajouter de simple interrupteur qui pourrait couper une protection critique ; séparer planification, exécution, vérification et alertes |

### 12.2 Deux entrées signalées sans effet complet dans le service actuel

1. Les réglages d'apparence « carte » et « WhatsApp » sont indiqués comme non reliés au site dans le commentaire du service.
2. Les langues et catégories sont indiquées comme non lues par le site public.

Ces constats doivent être suivis comme anomalies fonctionnelles à investiguer. Ils ne sont pas corrigés dans TASK-021 et ne doivent pas être masqués en créant de nouveaux interrupteurs.

## 13. Proposition de regroupement cible — à valider avant maquette

Pour réduire la charge cognitive, le premier niveau du Centre pourrait présenter les familles suivantes. Il s'agit d'une proposition d'organisation, pas d'une nouvelle classification métier déjà approuvée :

1. **Comptes et accès** : inscription, politiques d'accès, rôles et délégations (lecture/accès aux réglages, pas de coupure globale proposée).
2. **Annonces et communauté** : publication, Découvrir, commentaires, avis, messagerie, favoris et visites.
3. **Services et notifications** : alertes, SMS, e-mail, WhatsApp, préférences et autres canaux.
4. **Vérification et confiance** : Badge Étoile, demandes annonceur, modération, réclamations et signalements.
5. **Finances et offres** : paiement, Premium, abonnements, sponsoring et monétisation, avec séparation explicite entre capacité technique et activation commerciale.
6. **Pilotage et sécurité** : analytique, journal de connexions, audit, santé, incidents et sauvegardes.

Chaque famille ouvre des fiches de fonctionnalité. Les interrupteurs internes sont affichés comme options avancées uniquement lorsqu'ils représentent une option indépendante et sans risque de confusion. Les réglages métier, juridiques et de sécurité conservent leurs écrans dédiés.

### 13.1 Limites et décisions encore nécessaires

- Cette proposition de familles doit être comparée à la navigation réelle et à la spécification Superadmin existante avant de figer la maquette.
- Les effets de désactivation des 10 éléments sans interrupteur ne sont pas tous documentés dans le code du Centre des activations ; ils nécessitent une cartographie des routes/services et des scénarios métier.
- Aucun état de production n'a été lu. Les valeurs par défaut dans les normaliseurs ou les variables de configuration ne prouvent pas la valeur actuellement enregistrée en production.
- Les fournisseurs n'ont pas été appelés ; aucun secret n'a été lu ou exposé ; aucune vérification de connexion externe n'a été exécutée.
- Le travail reste documentaire/statique : aucun code, schéma SQL, paramètre d'environnement, service externe ou donnée réelle n'a été modifié.


## 14. Comparaison à la navigation réelle et à la spécification Superadmin

### 14.1 Navigation réellement présente dans `public/js/owner/main.js`

Le menu du Owner Control Center consulté comprend 8 groupes et environ 50 entrées de navigation : Pilotage ; Utilisateurs & comptes ; Paiements & Premium ; Gestion économique ; Annonces & modération ; Clients & croissance ; Paramètres du site ; Système & sécurité. Le Centre des activations est déjà une entrée de « Paramètres du site ». Les pages « Conditions & exceptions », « Personnalisation du site », « Paiements & finances », « Configuration de la monétisation », « WhatsApp », « Sauvegardes & restaurations », « Journal d'audit » et les autres vues dédiées existent séparément dans le routeur.

Le menu applique un filtrage des entrées selon les modules accessibles retournés par le serveur. La fonction de navigation indique que les entrées sans correspondance dans `MODULE_OF` sont réservées au Superadmin ; le serveur reste le contrôle réel des API. Cette logique de délégation ne doit pas être confondue avec les interrupteurs qui ouvrent ou ferment une fonctionnalité destinée aux utilisateurs.

### 14.2 Comparaison avec `Important/SPECIFICATION_SUPERADMIN.md`

La spécification Superadmin existante présente au §5 une navigation fonctionnelle cible (visiteurs, utilisateurs, annonceurs/agences/agents, annonces, performance, interactions, contacts, marché, paiements, publicité, modération, alertes, historique, rapports, paramètres, etc.) et précise leur disponibilité selon les données actuelles. Elle est un document de conception, pas une autorisation de modification du code.

Le regroupement en six familles proposé au §13 de cette fiche ne doit donc **pas remplacer le menu Owner existant ni la navigation analytique du §5**. Il constitue uniquement une vue d'organisation du Centre des activations, afin de retrouver plus facilement les commandes et états liés aux services.

### 14.3 Maquette fonctionnelle proposée (sans code)

**Écran d'accueil — Centre de contrôle**

- Titre : « Centre de contrôle » ; sous-titre : « État des services et configurations IKA SÔ ».
- Bandeau de synthèse : nombre de services prêts, configurations requises, services désactivés et alertes de dépendances. Les nombres doivent provenir de vérifications réelles ; afficher « Non vérifié » si aucune vérification n'a été exécutée.
- Six familles présentées sous forme de cartes : Comptes et accès ; Annonces et communauté ; Services et notifications ; Vérification et confiance ; Finances et offres ; Pilotage et sécurité.
- Chaque carte indique les fonctionnalités qu'elle contient, leur état réel et un lien vers les réglages existants. Les cartes ne doivent pas introduire de nouvelles permissions.

**Fiche d'une fonctionnalité**

- Nom, description métier et portée (site public, comptes, personnel, sécurité ou fournisseur externe).
- Commande principale seulement si le contrôle représente réellement l'activation globale d'un module/service.
- État distinct : Désactivé ; Configuration requise ; Prêt (contrôles réussis) ; Erreur/indisponible ; Bloqué par une dépendance ; Non vérifié.
- Prérequis affichés en langage simple, avec leur résultat : « présent », « absent », « vérification réussie », « test non effectué ».
- Réglages avancés repliés et lien vers l'écran métier existant pour les règles qui ne sont pas des sous-fonctions techniques.
- Conséquences de désactivation, données conservées et actions qui restent disponibles.
- Historique visible des changements, avec acteur, date, action, résultat et motif ; tant que l'historique n'est pas unifié, préciser sa portée.

**Assistant guidé conditionnel**

1. Résumer le service à configurer et expliquer pourquoi cette étape est nécessaire.
2. Demander uniquement les paramètres manquants ; saisir les secrets dans un formulaire sécurisé qui ne les réaffiche jamais.
3. Enregistrer la configuration sans activer automatiquement la monétisation.
4. Effectuer les vérifications techniques autorisées (format, présence, connexion ou envoi de test dans un environnement approprié).
5. Afficher le résultat et laisser le Superadmin confirmer l'activation lorsqu'elle a un impact métier ou financier.
6. En cas d'échec, laisser le service inactif et expliquer la correction, sans état partiellement activé.

**Confirmation de désactivation**

- Présenter les effets connus avant confirmation.
- Distinguer arrêt des nouvelles opérations, accès en lecture, traitement des opérations déjà commencées et conservation des données.
- Pour les effets non établis, bloquer la désactivation ou demander une décision métier préalable ; ne pas inventer de comportement de cascade.

### 14.4 Correspondance de principe entre familles et réglages existants

| Famille de l'écran | Contrôles/écrans existants à présenter | Ce qui ne doit pas devenir un simple interrupteur |
|---|---|---|
| Comptes et accès | Utilisateurs, permissions, délégations, règles d'inscription | Promotion de rôle, attribution de droits, récupération des deux Superadmins |
| Annonces et communauté | Annonces, Découvrir, commentaires, avis, messagerie, alertes, expirations | Obligation de demande annonceur, sanctions, règles de modération, conservation des conversations |
| Services et notifications | SMS, e-mail, WhatsApp, préférences et services de consentement | Consentement individuel des visiteurs ; les canaux doivent rester indépendants des droits commerciaux |
| Vérification et confiance | Badge Étoile, vérifications, demandes annonceur, signalements, réclamations | Décisions d'approbation, vérification juridique des pièces et sanctions |
| Finances et offres | Paiement, Premium, abonnements, sponsoring, catalogue, commandes, journal | Activation commerciale, encaissement réel, remboursements, commissions et retraits |
| Pilotage et sécurité | Analytique, journal de connexions, audit, santé, incidents, sauvegardes | Collecte de données personnelles, politiques de rétention, désactivation des protections et restauration |

### 14.5 Statut de la conception

Cette maquette est une proposition fonctionnelle rédigée pour arbitrage. Elle n'a pas été implémentée, et le regroupement des six familles n'est pas encore validé par le propriétaire. La prochaine validation attendue porte uniquement sur l'organisation et les libellés de l'écran, pas sur l'activation de services réels ni sur la modification des règles métier.


## 12. Décision complémentaire du propriétaire — organisation sans doublons (02/12/2026)

Le propriétaire valide le **point A : les six familles proposées** pour organiser le Centre des activations. Cette validation porte sur l'organisation du Centre des activations uniquement ; elle ne remplace ni la navigation générale du Superadmin, ni les pages métier, ni les écrans de configuration existants.

Les six familles retenues sont :

1. **Comptes et accès**
2. **Annonces et communauté**
3. **Services et notifications**
4. **Vérification et confiance**
5. **Finances et offres**
6. **Pilotage et sécurité**

Cette organisation doit consolider les propositions précédentes, et non les remplacer : le modèle hybride C, les commandes principales, les réglages automatiques sûrs, les fiches détaillées, les liens vers les écrans métier existants et l'assistant guidé conditionnel restent complémentaires.

### 12.1 Règle impérative : un seul emplacement officiel par commande

- Chaque module ou fonction pilotable possède **un seul emplacement canonique** pour son interrupteur principal.
- Le même interrupteur ne doit pas être reproduit dans une autre page, un tableau de bord, une fiche de réglage ou un raccourci.
- Une page secondaire peut afficher l'état en lecture seule et proposer un lien vers l'emplacement canonique, mais ne doit pas offrir une deuxième commande.
- Les réglages détaillés restent dans leur écran métier de référence ; la fiche du Centre renvoie vers cet écran au lieu de recopier les formulaires ou de créer des réglages concurrents.
- Chaque réglage possède une seule source de vérité. Si plusieurs écrans semblent modifier le même état, l'audit doit identifier la source réelle avant toute refonte.
- Une fonction ayant une portée métier, juridique, financière ou de sécurité distincte peut conserver une commande distincte : il ne faut pas fusionner artificiellement des politiques différentes sous prétexte d'éviter les doublons.
- Les contrôles existants sans interrupteur ne deviennent pas automatiquement activables. Leur nature, leur propriétaire fonctionnel et leur emplacement doivent être validés au préalable.

### 12.2 Fiche d'instruction obligatoire pour chaque module

Chaque module présenté dans le Centre doit disposer d'une fiche d'instruction complète, accessible depuis son entrée, qui retrace le chemin d'activation de bout en bout. Cette fiche est une documentation d'aide et de traçabilité ; elle ne crée pas un second écran de commande.

La fiche doit contenir au minimum :

1. Nom officiel du module, objectif, périmètre et utilisateurs concernés.
2. Famille de rattachement et emplacement unique de l'interrupteur principal.
3. Écran métier de référence pour les réglages détaillés, avec lien direct ; préciser les éléments qui restent dans cet écran.
4. État actuel et signification des états possibles, sans déclarer un service opérationnel sur la seule présence d'une variable ou d'une clé.
5. Pré requis internes, modules dépendants, services externes et ordre de préparation.
6. Étapes exactes à suivre avant activation, avec distinction entre automatisation sûre et intervention humaine.
7. Paramètres obligatoires et facultatifs, emplacement où les renseigner et responsable autorisé à le faire.
8. Étapes de l'assistant guidé, uniquement lorsque des informations ou validations manquent.
9. Contrôles réalisables, méthode de test, résultat attendu et limites des vérifications.
10. Confirmation nécessaire avant activation et effets fonctionnels ou commerciaux éventuels.
11. Procédure d'activation finale, vérification après activation et preuve à consigner.
12. Procédure de désactivation, conséquences, opérations en cours, conservation des données et retour à l'état précédent, selon les règles vérifiées.
13. Permissions requises, contrôles serveur, événements d'audit et informations qui ne doivent jamais être exposées.
14. Scénarios d'erreur, diagnostic, résolution et cas où l'activation doit rester bloquée.
15. Tests de non-régression et critères de recette.
16. Date/version de la fiche, statut de vérification et éléments qui restent à confirmer.

Aucune étape, dépendance, route, variable, permission ou procédure ne doit être inventée : les éléments non vérifiés seront explicitement marqués « à confirmer » ou « non vérifié ».

### 12.3 Assistance complémentaire, sans duplication

L'assistance doit être un mécanisme transversal réutilisable, cohérent avec l'approche C :

- Elle explique pourquoi une étape est nécessaire et indique le chemin exact vers l'écran officiel où agir.
- Elle peut guider l'utilisateur pas à pas, contrôler les champs manquants et lancer les vérifications autorisées.
- Elle ne stocke pas une deuxième copie de paramètres métier et ne crée pas de commandes concurrentes.
- Les secrets sont saisis uniquement dans le parcours sécurisé prévu ; ils ne sont jamais réaffichés ni consignés dans les journaux.
- Si un réglage existe déjà ailleurs, l'assistant renvoie vers son écran de référence ou utilise le service existant après validation technique ; il ne crée pas un formulaire parallèle.
- Si l'assistant ne peut pas vérifier un fournisseur ou une action réelle, il le dit clairement et laisse l'état « non vérifié » ou « configuration requise ».
- L'assistance ne contourne jamais une validation Superadmin, une permission, un consentement utilisateur ou une autorisation commerciale.

## 13. Règles de consolidation et de conception de la maquette

La prochaine maquette devra présenter les six familles, mais aussi démontrer concrètement l'absence de doublons :

- Un catalogue central des modules et politiques pilotables, avec une fiche unique par entrée.
- Un identifiant stable et un propriétaire fonctionnel pour chaque commande.
- Une seule commande d'activation/désactivation par module ou politique concernée.
- Un état en lecture seule dans les autres écrans, avec renvoi vers l'emplacement canonique.
- Un lien vers les réglages métier existants plutôt qu'une copie des réglages.
- Une fiche d'instruction complète et un assistant contextuel réutilisable.
- Une distinction explicite entre activation technique, configuration du fournisseur, disponibilité testée, activation commerciale et consentement du visiteur.
- Un inventaire des doublons potentiels existants, notamment les contrôles CRM/Premium repérés dans plusieurs vues, avant toute suppression ou déplacement.
- Une matrice de correspondance entre les 15 interrupteurs actuels, les six familles, leurs écrans de référence, leurs dépendances et leurs fiches d'instruction.

Les six familles sont validées comme structure cible. Le détail de rattachement de chaque commande, les éventuels déplacements d'interrupteurs et les modifications de pages existantes restent à confirmer après inventaire exhaustif. Aucun réglage ne doit être déplacé ou supprimé sur la seule base de cette validation.

## 14. Journal de décision complémentaire

- Le propriétaire a choisi le point A et validé les six familles.
- Le propriétaire a précisé l'exigence de non-duplication : une commande/interrupteur à un seul emplacement officiel.
- Le propriétaire demande une fiche d'instruction retraçant le parcours complet d'activation de chaque module.
- L'assistance guidée est conservée et renforcée comme couche d'accompagnement, sans duplication d'écran, de réglage ou de commande.
- Suivi documentaire uniquement : aucun code applicatif, SQL, paramètre, fournisseur externe ou environnement de production modifié.
- Aucune fusion, aucune publication de PR et aucun déploiement effectués.


## 15. Maquette fonctionnelle consolidée — proposition V1 (02/12/2026)

Cette maquette est un cadrage d'interface et de parcours, pas une implémentation. Elle respecte le choix des six familles et la règle d'un emplacement canonique par commande. Le rattachement ci-dessous est une **proposition de classement à confirmer** pendant la vérification des écrans et des propriétaires fonctionnels ; il n'autorise aucun déplacement de contrôle.

### 15.1 Écran d'accueil du Centre des activations

Structure proposée :

- En-tête « Centre de contrôle — Activations » avec recherche de module et date de dernière vérification.
- Bandeau d'état global : nombre de modules actifs, désactivés, configuration requise, bloqués par dépendance et non vérifiés. Les nombres sont calculés depuis les données réelles ; aucun chiffre fictif dans l'interface.
- Six cartes de familles. Chaque carte affiche le nombre réel d'éléments, les états agrégés et un accès aux fiches. Les cartes ne contiennent **aucun interrupteur**.
- Liste des modules de la famille sélectionnée : nom, objectif court, état en lecture seule, dépendance bloquante éventuelle, date du dernier contrôle et action « Ouvrir la fiche ».
- Recherche globale qui mène à la fiche unique du module.
- Historique global à construire à partir de la source d'audit canonique ; tant que l'historique transversal n'est pas complet, l'écran doit signaler explicitement son périmètre et ne pas le présenter comme exhaustif.

### 15.2 Fiche unique d'un module ou d'une politique

La fiche constitue l'unique emplacement de la commande principale, lorsqu'il s'agit bien d'un module activable. Elle contient :

1. Identité, objectif, périmètre et famille.
2. État actuel, date et nature du dernier contrôle.
3. Commande principale unique « Activer / Désactiver » — absente pour les éléments qui sont seulement des politiques, des préférences individuelles ou des vues d'information sans commande globale.
4. Pré requis et dépendances, avec état de chaque élément.
5. Étapes de configuration automatique sûres, exécutées uniquement si elles sont déjà définies et sans modifier les règles métier.
6. Réglages avancés en lecture descriptive et lien vers l'écran métier de référence ; aucun formulaire recopié.
7. Fiche d'instruction complète, accessible dans un onglet/volet de la même fiche.
8. Historique des actions, acteur, résultat et motif.
9. Conséquences de la désactivation et opérations en cours, si applicables.
10. Assistance guidée contextuelle lorsque l'intervention humaine est nécessaire.

Les autres pages peuvent afficher un badge d'état en lecture seule et un lien « Gérer dans le Centre des activations », jamais une deuxième commande.

### 15.3 Matrice de classement provisoire des 15 contrôles actuels

| Contrôle actuellement recensé | Famille cible proposée | Nature à préserver | Emplacement de commande cible |
|---|---|---|---|
| CRM | Comptes et accès | Module fonctionnel | Fiche unique CRM |
| Premium | Finances et offres | Module / offre de compte ; séparer technique et commercial | Fiche unique Premium, sans activer l'offre commerciale |
| Commentaires | Annonces et communauté | Fonction communautaire | Fiche unique Commentaires |
| Avis sur les annonceurs | Annonces et communauté | Fonction communautaire | Fiche unique Avis |
| Messagerie | Annonces et communauté | Module ; coupure d'envoi sans supposer la suppression de lecture | Fiche unique Messagerie |
| Découvrir | Annonces et communauté | Fonction + règles métier avancées | Fiche unique Découvrir |
| Liens vidéo dans Découvrir | Annonces et communauté | Option avancée de Découvrir, pas un module autonome | Dans la fiche Découvrir ; aucune commande indépendante |
| Alertes programmées | Services et notifications | Fonction de notification + quotas/durée | Fiche unique Alertes |
| Demande « Devenir annonceur » obligatoire | Comptes et accès | Politique métier d'accès, pas un module | Fiche de politique dédiée, confirmation renforcée |
| Paiement en ligne | Finances et offres | Fonction financière sensible, distincte de la monétisation | Fiche unique Paiement en ligne |
| Badge Étoile | Vérification et confiance | Service de vérification avec workflow et paramètres | Fiche unique Badge Étoile |
| WhatsApp décision Premium | Services et notifications | Canal externe rattaché à Premium, pas un module autonome | Fiche Premium / notification WhatsApp selon la source de vérité à confirmer ; aucun second interrupteur |
| Collecte d'audience | Pilotage et sécurité | Fonction analytique soumise aux deux verrous existants et au consentement | Fiche unique Analytique |
| Journal de connexions | Pilotage et sécurité | Contrôle de sécurité / traçabilité | Fiche unique Journal de connexions |
| Préférences visiteurs | Pilotage et sécurité | Paramètre du service de consentement, distinct des choix individuels | Fiche unique Préférences et consentement |

**Point à résoudre avant maquette finale :** WhatsApp décision Premium est actuellement stocké dans les règles de compte et présenté comme un interrupteur séparé. Il faut déterminer si la commande unique sera rattachée à la fiche Premium ou à la fiche Notifications, en respectant la source de vérité existante et sans conserver deux commandes. Ce choix ne sera pas deviné.

### 15.4 Exemple de fiche d'instruction — Paiement en ligne

Cet exemple montre le niveau de détail attendu ; les chemins exacts des écrans métier seront renseignés après vérification des vues et routes correspondantes.

- **But :** permettre le paiement en ligne lorsque le fournisseur et le cadre commercial ont été dûment configurés et autorisés.
- **Commande unique :** fiche « Paiement en ligne » du Centre des activations.
- **Séparation obligatoire :** activer techniquement le module ne valide ni une offre payante, ni une commission, ni un abonnement, ni l'ouverture de paiements réels.
- **Étape 1 — Lire les prérequis :** fournisseur prévu, environnement de test, paramètres requis, permissions et dépendances.
- **Étape 2 — Ouvrir la configuration officielle :** suivre le lien vers l'écran métier existant ; ne pas recopier les champs dans le Centre.
- **Étape 3 — Enregistrer les paramètres :** utiliser le mécanisme sécurisé existant ; ne jamais afficher les secrets après sauvegarde.
- **Étape 4 — Vérifier la configuration :** distinguer paramètre présent, authentification réussie, connectivité et transaction de test. Le contrôle actuellement recensé vérifie seulement la présence de PAYMENT_PROVIDER ; il ne prouve pas l'authentification ni le fonctionnement du paiement.
- **Étape 5 — Corriger les prérequis manquants :** l'assistant explique l'erreur et renvoie vers l'écran de référence. Le module reste inactif si le contrôle requis échoue.
- **Étape 6 — Confirmer l'activation technique :** confirmation explicite après les vérifications prévues. Toute ouverture commerciale ou transaction réelle requiert une décision distincte du propriétaire.
- **Étape 7 — Contrôler après activation :** vérifier les parcours autorisés en environnement de test, les retours serveur, les journaux et les erreurs.
- **Étape 8 — Désactiver :** expliquer l'effet sur les nouveaux paiements et les opérations déjà initiées ; ne pas interrompre ni altérer une transaction en cours sans règle métier vérifiée.
- **Preuves à conserver :** résultat et date de chaque contrôle, acteur, environnement (test/production), référence non secrète, état avant/après et éventuelles limites.
- **État connu à ce stade :** la présence de la variable fournisseur est contrôlée dans le code recensé ; authentification/connectivité et paiement de test non démontrés par ce contrôle. L'état réel de production n'a pas été vérifié.

### 15.5 Fiche d'instruction type — champs obligatoires pour les 15 entrées

Chaque fiche sera produite à partir du modèle suivant : identité et famille ; nature du contrôle ; emplacement canonique unique ; lien de réglage métier ; état réel et preuve ; prérequis ; dépendances et ordre ; étapes automatisées ; étapes manuelles ; assistant et champs manquants ; vérifications et tests ; procédure d'activation ; effets et confirmations ; désactivation et opérations en cours ; permissions serveur ; audit ; erreurs et dépannage ; non-régression ; version et statut de vérification.

### 15.6 Points d'attention visuels et ergonomiques

- Ne pas transformer les six familles en six nouveaux menus parallèles dans la navigation Owner générale.
- Ne pas afficher les 15 contrôles comme 15 interrupteurs sur l'accueil.
- Ne pas multiplier les interrupteurs pour les options internes ; les présenter comme options documentées dans la fiche parente si leur nature le permet.
- Distinguer visuellement les modules activables des politiques métier, contrôles de sécurité, préférences de consentement et options de canal.
- Utiliser les états « configuration requise », « prêt — contrôle effectué », « désactivé », « bloqué » et « non vérifié » ; ne pas employer « prêt » sans preuve.
- Prévoir affichage responsive, navigation clavier, libellés explicites et confirmations accessibles.
- Aucun chiffre, taux de réussite, fournisseur « opérationnel » ou historique exhaustif ne doit être simulé dans la maquette.

### 15.7 Validation et limites

- Six familles : validées par le propriétaire.
- Règle anti-doublons et fiche d'instruction par module : validées comme exigences.
- Classement détaillé des 15 contrôles : proposition de travail, pas encore validée.
- Emplacements canoniques, liens exacts et source de vérité WhatsApp : à vérifier dans les vues/services.
- Maquette : cadrage documentaire seulement ; aucun écran applicatif ni code modifié.
- Aucun test automatisé, appel fournisseur, contrôle de base réelle ou recette navigateur exécuté dans cette étape.
- Aucune fusion, PR ou mise en production.


## 16. Fiches d'instruction V1 — 15 contrôles recensés

**Statut commun :** fiches de cadrage documentaire, non encore certifiées par une inspection exhaustive du code et des écrans. Les emplacements indiqués ci-dessous sont des emplacements cibles proposés, pas une preuve que le contrôle s'y trouve déjà. Aucun déplacement ni suppression n'est autorisé par cette documentation.

### 16.0 Règles communes applicables aux 15 fiches

- L'état « prêt » exige des contrôles exécutés et datés ; la simple présence d'une variable, d'un identifiant ou d'un paramètre ne suffit pas.
- L'assistant explique les étapes et renvoie vers l'écran métier canonique. Il ne crée pas une deuxième copie de formulaire ou de réglage.
- Une seule commande canonique par module réellement activable. Les règles métier, préférences individuelles, sous-options et contrôles de sécurité ne sont pas transformés artificiellement en modules.
- Toute commande sensible est protégée côté serveur par les permissions Superadmin, une validation des dépendances, une journalisation de l'acteur et du résultat, et une protection contre les activations partielles.
- Les secrets sont saisis dans le mécanisme sécurisé existant ; ils ne sont ni renvoyés au navigateur, ni réaffichés, ni écrits dans les journaux.
- Les activations techniques restent séparées des paiements réels, commissions, abonnements, sponsoring et autres effets commerciaux. Les interrupteurs commerciaux restent OFF par défaut.
- Avant une désactivation : afficher les effets connus et les opérations en cours. Si les conséquences ou la conservation des données ne sont pas documentées, bloquer l'action et demander une décision métier.
- Tests minimaux communs : accès refusé pour tout rôle non autorisé ; activation idempotente ; prérequis manquant ; dépendance indisponible ; erreur fournisseur ; journal d'audit ; absence de secret dans la réponse et les logs ; désactivation sans perte ou interruption non prévue ; non-régression du parcours utilisateur.
- Chaque fiche devra être complétée après audit avec le chemin exact du menu, la route/vue, l'API/service, la clé de configuration, les dépendances confirmées, les tests automatisés existants et les preuves d'exécution.

### 16.1 Fiche — CRM

- **Famille :** Comptes et accès.
- **Objectif / portée :** activer les fonctions CRM recensées dans le Centre. Le périmètre fonctionnel exact (contacts, fiches, suivi et actions permises) doit être confirmé dans le code et la spécification métier.
- **Nature :** module fonctionnel ; ne pas confondre avec les droits d'accès aux comptes.
- **Commande canonique cible :** fiche CRM dans le Centre des activations. Les autres pages ne montrent qu'un état en lecture seule et un lien.
- **Préparation :** inventorier les vues CRM, les routes/API, les tables et les rôles qui y accèdent ; relever le contrôle CRM éventuellement dupliqué dans la personnalisation du site.
- **Parcours :** ouvrir la fiche ; consulter les fonctions incluses ; vérifier les dépendances de stockage et d'autorisation ; renvoyer vers les réglages CRM existants ; exécuter les contrôles ; confirmer l'activation technique.
- **Assistant :** guider vers les réglages CRM existants ; ne pas créer de champs de configuration parallèles.
- **Vérifications :** accès autorisé selon rôle ; cloisonnement des données ; liste et détail CRM disponibles pour les rôles prévus ; erreurs API traitées ; état du module cohérent entre pages.
- **Désactivation :** définir précisément si elle bloque création, modification ou consultation. Tant que ce comportement et les opérations en cours ne sont pas confirmés, ne pas désactiver.
- **Points ouverts :** source de vérité et doublon CRM à auditer ; périmètre fonctionnel exact à confirmer.

### 16.2 Fiche — Premium

- **Famille :** Finances et offres.
- **Objectif / portée :** piloter le module Premium sans confondre sa disponibilité technique avec l'achat, l'attribution ou la facturation d'une offre.
- **Nature :** module et ensemble de règles/offres ; les politiques commerciales conservent leurs propres validations.
- **Commande canonique cible :** fiche Premium unique ; toutes les vues secondaires deviennent des états et liens en lecture seule après audit des doublons.
- **Préparation :** cartographier les contrôles Premium dans le Centre et la personnalisation du site ; inventorier les règles d'éligibilité, durées, tarifs, badges et dépendances.
- **Parcours :** consulter les règles métier existantes ; vérifier les dépendances ; ouvrir les réglages officiels ; effectuer les tests non commerciaux ; demander confirmation pour l'activation technique.
- **Assistant :** indiquer les paramètres manquants et ouvrir l'écran de référence ; ne jamais modifier automatiquement prix, durée, éligibilité ou facturation.
- **Vérifications :** rôles autorisés ; cohérence des états Premium ; calculs et expirations conformes aux règles existantes ; absence d'activation d'une offre payante par simple activation technique.
- **Désactivation :** ne pas supprimer les droits, avantages ou périodes déjà accordés sans règle métier explicite ; préciser l'effet sur les membres actifs et les renouvellements.
- **Points ouverts :** audit impératif des commandes CRM/Premium en doublon et identification de la source de vérité avant toute consolidation.

### 16.3 Fiche — Commentaires

- **Famille :** Annonces et communauté.
- **Objectif / portée :** autoriser ou suspendre la fonctionnalité de commentaires telle que déjà implémentée.
- **Nature :** fonction communautaire.
- **Commande canonique cible :** fiche Commentaires.
- **Préparation :** confirmer les écrans concernés, les endpoints, les règles de visibilité, modération et conservation.
- **Parcours :** vérifier la modération et les permissions ; contrôler les dépendances annonce/profil ; tester création et consultation avec les rôles prévus ; confirmer l'activation.
- **Assistant :** fournir les liens vers les paramètres de modération existants, sans en créer de copie.
- **Vérifications :** utilisateur autorisé peut commenter selon les règles ; utilisateur interdit/refusé ne peut pas contourner le contrôle par API ; modération et signalement restent cohérents.
- **Désactivation :** déterminer si seuls les nouveaux commentaires sont bloqués ou si la lecture reste disponible ; ne pas masquer ni supprimer l'historique sans décision.
- **Points ouverts :** comportement exact de consultation après désactivation à vérifier.

### 16.4 Fiche — Avis sur les annonceurs

- **Famille :** Annonces et communauté.
- **Objectif / portée :** gérer la disponibilité des avis/évaluations sur les annonceurs.
- **Nature :** fonction communautaire avec risque de réputation et d'abus.
- **Commande canonique cible :** fiche Avis sur les annonceurs.
- **Préparation :** vérifier critères d'éligibilité, prévention des avis multiples/frauduleux, modération, signalement, affichage et éventuelle note agrégée.
- **Parcours :** vérifier les règles d'éligibilité et de modération ; tester publication, modification éventuelle, signalement et affichage ; confirmer.
- **Assistant :** orienter vers les paramètres métier et la file de modération existants.
- **Vérifications :** seuls les profils éligibles déposent un avis ; contrôles serveur non contournables ; avis supprimés/modérés traités conformément aux règles ; aucune note ou statistique fictive.
- **Désactivation :** déterminer si l'écriture seule est bloquée ou si l'affichage historique est aussi affecté ; ne pas effacer les avis.
- **Points ouverts :** politique de modification, suppression, droit de réponse et conservation à confirmer.

### 16.5 Fiche — Messagerie

- **Famille :** Annonces et communauté.
- **Objectif / portée :** piloter l'envoi de nouveaux messages tout en préservant la distinction déjà recensée : l'interrupteur actuel arrête l'envoi, mais la lecture des conversations reste possible.
- **Nature :** module de communication.
- **Commande canonique cible :** fiche Messagerie.
- **Préparation :** inventorier conversations, envoi, pièces jointes, signalement, blocage, notifications et règles anti-abus.
- **Parcours :** vérifier les permissions et limites ; tester conversation existante, nouveau message, utilisateur bloqué et signalement ; confirmer l'activation.
- **Assistant :** expliquer les fonctions qui restent disponibles ; renvoyer vers les paramètres existants.
- **Vérifications :** contrôle côté serveur de l'envoi ; lecture conforme aux droits ; blocage effectif des utilisateurs interdits ; aucune fuite entre conversations.
- **Désactivation :** préserver la lecture selon le comportement existant ; bloquer les nouveaux envois sans supprimer les conversations ; gérer les messages déjà en cours d'envoi.
- **Points ouverts :** vérifier précisément les pièces jointes, notifications et cas d'envoi en file.

### 16.6 Fiche — Découvrir

- **Famille :** Annonces et communauté.
- **Objectif / portée :** activer le flux Découvrir et ses règles de publication/visibilité recensées.
- **Nature :** fonctionnalité composée de règles et de paramètres avancés.
- **Commande canonique cible :** fiche Découvrir ; les réglages de photos, fréquence, téléphone et signalements restent dans leur écran métier de référence.
- **Préparation :** vérifier les règles de contenu, limites, modération, visibilité et dépendances média.
- **Parcours :** contrôler les prérequis ; ouvrir les réglages existants ; tester consultation, publication autorisée, signalement et modération ; confirmer.
- **Assistant :** expliquer chaque prérequis et renvoyer vers le paramétrage officiel.
- **Vérifications :** règles de visibilité appliquées côté serveur ; limites respectées ; contenus non autorisés refusés ; signalements acheminés.
- **Désactivation :** préciser si le flux est masqué, si les contenus restent consultables par lien direct et si la publication est bloquée ; ne supprimer aucun contenu.
- **Points ouverts :** définir les effets exacts sur les liens directs, les publications existantes et les contenus en modération.

### 16.7 Fiche — Liens vidéo dans Découvrir

- **Famille :** Annonces et communauté.
- **Objectif / portée :** autoriser ou refuser les liens vidéo dans le périmètre Découvrir.
- **Nature :** option avancée de Découvrir, pas un module autonome.
- **Commande canonique cible :** réglage enfant dans la fiche Découvrir, sans interrupteur global indépendant supplémentaire.
- **Préparation :** confirmer formats, domaines acceptés, validation d'URL, affichage, sécurité et éventuels services tiers.
- **Parcours :** ouvrir les réglages Découvrir ; vérifier les règles URL ; tester un lien valide, un domaine non autorisé, une URL malformée et une tentative d'injection ; enregistrer dans l'écran canonique.
- **Assistant :** expliquer la règle et le test à effectuer ; ne pas créer de deuxième formulaire.
- **Vérifications :** validation serveur ; protection contre URL dangereuse et contenu intégré non fiable ; affichage sûr sur mobile.
- **Désactivation :** bloquer les nouveaux liens ; déterminer le rendu des liens déjà publiés sans les supprimer.
- **Points ouverts :** liste des domaines, politique d'aperçu et traitement des anciens contenus à vérifier.

### 16.8 Fiche — Alertes programmées

- **Famille :** Services et notifications.
- **Objectif / portée :** permettre les alertes programmées dans les limites de quotas et de durée déjà recensées.
- **Nature :** service de notification avec règles de consommation.
- **Commande canonique cible :** fiche Alertes programmées ; quotas et durées restent dans l'écran métier existant.
- **Préparation :** inventorier ordonnanceur, tâches planifiées, files, fuseaux horaires, quotas, modèles, canaux et mécanismes de reprise.
- **Parcours :** vérifier l'ordonnanceur et les paramètres ; vérifier les modèles et destinataires ; exécuter un test non intrusif ; confirmer l'activation.
- **Assistant :** guider vers la configuration de quotas et de durée sans dupliquer ces champs.
- **Vérifications :** déclenchement à l'heure attendue ; respect des quotas ; absence de doublons ; échec et reprise journalisés ; désabonnement et consentement respectés.
- **Désactivation :** définir le sort des alertes déjà planifiées et des tâches en file ; ne pas envoyer après arrêt si la règle le prévoit.
- **Points ouverts :** canaux effectifs, mécanisme de planification et comportement des tâches en attente à confirmer.

### 16.9 Fiche — Demande « Devenir annonceur » obligatoire

- **Famille :** Comptes et accès.
- **Objectif / portée :** appliquer la politique selon laquelle un utilisateur doit soumettre une demande pour devenir annonceur, si cette règle est activée.
- **Nature :** politique métier d'accès, pas un module technique ordinaire.
- **Commande canonique cible :** fiche de politique dédiée avec confirmation renforcée ; ne pas la présenter comme un simple interrupteur de service.
- **Préparation :** cartographier inscription, conversion de compte, validation de demande, rôles et annonces existantes.
- **Parcours :** consulter la règle et ses effets ; vérifier les demandes en attente ; présenter les conséquences sur nouveaux et anciens comptes ; obtenir la confirmation du propriétaire avant changement.
- **Assistant :** expliquer les étapes de demande et renvoyer vers le processus de validation existant.
- **Vérifications :** un utilisateur sans statut requis ne peut pas publier par API ; le processus de demande et de décision est audité ; les comptes déjà autorisés restent traités selon les règles explicites.
- **Désactivation :** ne pas attribuer automatiquement le statut annonceur à tous les utilisateurs ; définir le traitement des demandes en cours et des comptes existants.
- **Points ouverts :** portée exacte sur anciens comptes, agences, propriétaires et démarches mandatées à confirmer.

### 16.10 Fiche — Paiement en ligne

- **Famille :** Finances et offres.
- **Objectif / portée :** rendre disponible techniquement le parcours de paiement en ligne sans ouvrir implicitement les paiements réels ou activer la monétisation.
- **Nature :** fonction financière sensible, distincte des commissions, abonnements et sponsoring.
- **Commande canonique cible :** fiche Paiement en ligne ; réglages fournisseur conservés dans l'écran métier de référence.
- **Préparation :** identifier le fournisseur sélectionné, environnement, identifiants, URLs de retour/webhook, devise, journal financier, rapprochement, remboursement et conditions de test.
- **Parcours :** ouvrir la configuration existante ; saisir les secrets dans le canal sécurisé ; vérifier présence, authentification, connectivité puis transaction de test séparément ; obtenir les validations nécessaires ; activer techniquement seulement après réussite.
- **Assistant :** afficher les prérequis manquants et liens vers l'écran officiel ; ne jamais stocker une deuxième copie des identifiants.
- **Vérifications :** signatures/webhooks vérifiés ; idempotence ; montants/devise exacts ; états de paiement cohérents ; journal financier ; échecs et remboursements traités ; aucun secret exposé.
- **Désactivation :** ne pas interrompre les transactions déjà initiées ; bloquer les nouvelles opérations selon règle approuvée ; préserver le journal et le rapprochement.
- **Points ouverts :** le contrôle actuellement recensé de PAYMENT_PROVIDER vérifie seulement une présence de configuration et ne prouve ni authentification ni paiement fonctionnel. Tests réels et ouverture commerciale requièrent une autorisation distincte du propriétaire.

### 16.11 Fiche — Badge Étoile

- **Famille :** Vérification et confiance.
- **Objectif / portée :** piloter le service de badge et son workflow de vérification, en conservant les critères, prix et durées existants.
- **Nature :** service de vérification et de confiance, avec effets potentiellement commerciaux.
- **Commande canonique cible :** fiche Badge Étoile ; les paramètres de prix/durée et le workflow restent dans leurs écrans de référence.
- **Préparation :** examiner les critères documentaires, états de demande, décision humaine, renouvellement, expiration, retrait et journal.
- **Parcours :** vérifier le workflow et les rôles ; contrôler les paramètres métier ; tester une demande fictive en environnement de test ; confirmer l'activation technique.
- **Assistant :** guider vers le paramétrage et expliquer les pièces ou étapes attendues sans valider automatiquement un dossier.
- **Vérifications :** décision réservée au rôle autorisé ; justificatifs protégés ; historique des décisions ; badge affiché uniquement si validation et période valides.
- **Désactivation :** déterminer si les badges déjà accordés restent visibles jusqu'à expiration ou sont suspendus ; aucune révocation massive sans décision.
- **Points ouverts :** portée exacte de l'interrupteur sur les demandes en cours et badges existants à vérifier.

### 16.12 Fiche — WhatsApp décision Premium

- **Famille provisoire :** Services et notifications.
- **Objectif / portée :** contrôler l'envoi WhatsApp lié à la décision Premium, sans confondre ce canal avec la messagerie générale.
- **Nature :** canal externe lié à un processus Premium ; rattachement final de la commande unique encore à arbitrer.
- **Commande canonique cible :** une seule commande, soit dans la fiche Premium, soit dans la fiche Notifications, selon la source de vérité technique après audit. Aucune duplication entre les deux.
- **Préparation :** identifier le service d'envoi, modèle de message, identifiant du numéro, jeton, consentement, statut du modèle et journal d'envoi.
- **Parcours :** ouvrir l'écran de configuration existant ; vérifier présence des paramètres ; tester l'authentification et un envoi de test autorisé ; confirmer l'activation du canal.
- **Assistant :** expliquer les paramètres manquants et renvoyer vers le mécanisme sécurisé existant ; ne jamais réafficher le jeton.
- **Vérifications :** présence des variables, authentification, statut du modèle, réponse fournisseur, consentement du destinataire, idempotence et gestion des échecs contrôlés séparément.
- **Désactivation :** arrêter les nouveaux envois concernés ; préciser le traitement des messages en file et ne pas supprimer l'historique.
- **Points ouverts :** le contrôle actuel vérifie la présence de WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID et WHATSAPP_TEMPLATE_PREMIUM ; il ne démontre pas qu'un message peut être envoyé. Le rattachement canonique reste à vérifier.

### 16.13 Fiche — Collecte d'audience

- **Famille :** Pilotage et sécurité.
- **Objectif / portée :** piloter la collecte analytique en respectant les deux verrous recensés et le consentement individuel.
- **Nature :** fonction analytique et traitement de données ; ce n'est pas une simple préférence d'affichage.
- **Commande canonique cible :** fiche Analytique, qui reflète les deux conditions techniques existantes ; les choix individuels restent gérés par le système de consentement.
- **Préparation :** identifier les événements collectés, données personnelles éventuelles, durée de conservation, accès, export et finalités.
- **Parcours :** vérifier le verrou d'environnement ANALYTICS_ENABLED et le paramètre DB analytics_enabled ; vérifier les règles de consentement ; effectuer un test avec consentement et un test sans consentement ; confirmer seulement si toutes les conditions sont satisfaites.
- **Assistant :** expliquer la différence entre activation globale et choix individuel ; ne pas modifier le consentement d'un visiteur.
- **Vérifications :** aucun événement non autorisé sans consentement requis ; minimisation des données ; droits d'accès ; conservation et suppression selon politique documentée.
- **Désactivation :** arrêter les nouvelles collectes ; ne pas supprimer les données historiques sans politique de conservation validée.
- **Points ouverts :** les deux verrous doivent être lus ensemble ; l'état du consentement du visiteur reste distinct. Les effets de chaque catégorie de consentement sont à vérifier.

### 16.14 Fiche — Journal de connexions

- **Famille :** Pilotage et sécurité.
- **Objectif / portée :** piloter la journalisation des connexions, distincte du journal d'audit général.
- **Nature :** contrôle de sécurité et de traçabilité.
- **Commande canonique cible :** fiche Journal de connexions.
- **Préparation :** inventorier événements capturés, champs enregistrés, accès, rétention, protection contre modification et alertes.
- **Parcours :** vérifier la destination de stockage et les permissions de consultation ; tester une connexion réussie et échouée ; confirmer l'enregistrement et l'accès restreint.
- **Assistant :** expliquer la différence entre journal de connexions et journal d'audit ; renvoyer vers les règles de sécurité.
- **Vérifications :** événements attendus présents ; données sensibles exclues ; accès restreint ; horodatage fiable ; aucune altération par utilisateur ordinaire.
- **Désactivation :** ne pas désactiver une obligation de traçabilité ou une mesure de sécurité sans décision explicite ; préserver les journaux déjà produits.
- **Points ouverts :** la clé security_log_enabled ne doit pas être assimilée au journal d'audit global ; périmètre exact et rétention à confirmer.

### 16.15 Fiche — Préférences visiteurs

- **Famille :** Pilotage et sécurité.
- **Objectif / portée :** piloter la disponibilité du panneau ou service de préférences visiteurs, sans écraser les choix de consentement déjà enregistrés par chaque visiteur.
- **Nature :** paramètre du service de consentement, distinct du consentement individuel.
- **Commande canonique cible :** fiche Préférences et consentement.
- **Préparation :** inventorier catégories, état par défaut, stockage, durée, preuve du consentement, retrait et comportement en cas d'absence de choix.
- **Parcours :** vérifier l'écran de préférences ; contrôler les catégories et le refus par défaut des catégories optionnelles lorsqu'aucun choix valide n'existe ; tester acceptation, refus, modification et retrait ; confirmer le service.
- **Assistant :** expliquer chaque catégorie et renvoyer vers l'écran canonique ; ne jamais choisir à la place du visiteur.
- **Vérifications :** aucun service optionnel non nécessaire avant consentement valide ; choix conservé et modifiable ; retrait respecté ; preuve et version de politique traçables.
- **Désactivation :** ne pas interpréter la désactivation du panneau comme un consentement général ; préserver les choix et appliquer la règle de protection documentée.
- **Points ouverts :** la clé consent_services.preferences.enabled concerne la disponibilité du service ; les décisions individuelles restent séparées. Le comportement exact si le panneau est indisponible doit être vérifié.

### 16.16 Contrôles de clôture avant toute implémentation

La phase documentaire ne pourra être déclarée prête pour développement qu'après :

1. Vérification dans le code de l'emplacement actuel et de la source de vérité de chaque commande.
2. Identification des routes, APIs, permissions serveur et tests liés à chaque entrée.
3. Vérification de chaque dépendance et de l'ordre de préparation.
4. Audit et décision explicite sur les doublons CRM/Premium.
5. Décision sur le rattachement canonique WhatsApp Premium.
6. Définition des effets exacts de désactivation et des opérations en cours.
7. Validation de la matrice finale des 15 entrées par le propriétaire.
8. Rédaction des liens internes exacts vers les écrans métier.
9. Plan de tests de non-régression et preuves attendues.
10. Autorisation explicite du propriétaire avant toute modification de code, SQL ou configuration.

**Limites de cette livraison :** les fiches sont détaillées à partir des contrôles déjà recensés dans TASK-021. Les comportements non démontrés sont explicitement marqués à vérifier. Aucun test applicatif, appel fournisseur, contrôle de base de production ou recette de navigateur n'a été exécuté. Aucun code, SQL, paramètre d'environnement ou service externe n'a été modifié.

## 17. Audit de correspondance des écrans, API, dépendances et tests (02/12/2026)

**Périmètre :** lecture statique de la branche `main` du dépôt au commit de code référencé par les résultats GitHub consultés (les fichiers consultés ont leurs SHA indiqués dans le rapport de session). Les documents de suivi sont sur `docs/task-021-fiches-instruction`. Cet audit ne prouve pas l'état de production et ne constitue pas une recette navigateur.

### 17.1 Architecture technique confirmée

- Vue du Centre : `public/js/owner/v-activations.js`.
- Service de lecture/écriture : `server/services/activations.js`.
- Routes : `GET /staff/owner/activations` et `PUT /staff/owner/activations/:key` dans `server/routes/index.js` (la matrice de routes du dépôt les repère aux lignes 1409–1410 du fichier audité).
- Construction du service : `server/services/index.js`.
- Le contrôle `accounts.requireStaff(actorId, "SUPERADMIN")` est appelé dans `overview` et `set` du service ; la route authentifie d'abord l'utilisateur, puis le service vérifie le rôle Superadmin.
- Les écritures sont déléguées aux services/réglages d'origine : `superadminSettings`, `ruleExceptions`, `starBadge`, `analytics`, `ownerCenter` et `consentServices`. Le Centre ne constitue donc pas une deuxième base de réglages.
- Le service journalise les changements du Centre avec l'action `ACTIVATION_CHANGE` dans `ika_moderation_audit`. Son historique propre est limité aux 30 dernières bascules effectuées depuis ce Centre ; les modifications faites dans les écrans métier n'y sont pas automatiquement reprises.

### 17.2 Matrice vérifiée des 15 commandes actuelles

| Commande | État / source de vérité | Écran métier de référence déjà présent | Constat de non-duplication / action documentaire |
|---|---|---|---|
| CRM | `main.modules.crm`, lu par `server/lib/modules.js` | Personnalisation du site > Apparence & modules (`#/customize`) | Doublon confirmé : case CRM dans `appearanceSection` et bouton CRM dans le Centre. Garder un seul emplacement canonique ; l'autre écran devient lecture seule avec lien. |
| Premium | `main.modules.premium`, lu par `server/lib/modules.js` | Personnalisation du site > Apparence & modules (`#/customize`) | Doublon confirmé : case Premium dans `appearanceSection` et bouton Premium dans le Centre. Séparer l'ouverture technique du module des réglages et décisions commerciales Premium. |
| Commentaires | `main.modules.comments` | Centre des activations | Aucun second interrupteur identifié dans les vues examinées. Le Centre est le seul emplacement d'action repéré à ce stade. |
| Avis sur les annonceurs | `main.modules.reviews` | Centre des activations | Aucun second interrupteur identifié dans les vues examinées. |
| Messagerie | `main.modules.messaging` | Centre des activations | Aucun second interrupteur identifié dans les vues examinées. La coupure bloque l'envoi ; la lecture reste prévue. |
| Découvrir | `account_rules.discoverEnabled` | Conditions & exceptions (`#/rules`) | Doublon confirmé : case `dOpen` dans `rulesView` et bouton Découvrir dans le Centre. |
| Liens vidéo dans Découvrir | `account_rules.discoverVideoLinks` | Conditions & exceptions (`#/rules`) | Doublon confirmé : case `dVideo` dans `rulesView` et bouton distinct dans le Centre. À conserver comme option avancée de Découvrir, pas comme module autonome. |
| Alertes programmées | `account_rules.alertsEnabled` | Conditions & exceptions (`#/rules`) | Doublon confirmé : case `alOn` dans `rulesView` et bouton Alertes dans le Centre. Quotas et durée restent des réglages distincts. |
| Demande « Devenir annonceur » obligatoire | `account_rules.advertiserApplicationRequired` | Conditions & exceptions (`#/rules`) | Doublon confirmé : case `advReq` dans `rulesView` et bouton dans le Centre. C'est une politique métier d'accès, pas un module ordinaire ; confirmation renforcée à conserver. |
| Paiement en ligne | `payments_policy.onlineEnabled` | Réglages paiement (`#/payment-settings`) | Doublon confirmé. Écart de lien : le Centre indique actuellement `#/payments`, qui route vers la vue Paiements, et non vers la vue Réglages paiement. Ne pas déplacer avant correction validée. |
| Badge Étoile | `star_badge_policy.enabled` | Réglages Badge Étoile (`#/star-settings`) | Doublon confirmé. Écart de lien : le Centre indique `#/trust`, qui ouvre Confiance & vérifications, et non la vue Réglages Badge Étoile. Le workflow des demandes reste distinct. |
| WhatsApp à la décision Premium | `account_rules.whatsappDecisionEnabled` | Conditions & exceptions (`#/rules`) ; configuration des secrets dans l'environnement serveur | Doublon confirmé : case `wa` dans `rulesView` et bouton dans le Centre. Le Centre vérifie la présence du jeton, de l'identifiant de numéro et du modèle Premium ; aucun envoi de test n'est effectué. Le modèle d'échéance d'abonnement agence est distinct et ne doit pas être confondu. |
| Collecte d'audience | `analytics_enabled` en base ET `ANALYTICS_ENABLED` dans l'environnement | Centre des activations pour la bascule en base ; variable d'environnement hors interface | Aucun second interrupteur d'interface identifié. Les deux verrous techniques et le consentement individuel restent distincts. |
| Journal de connexions | `security_log_enabled` dans `ika_settings` | Personnalisation du site > Sécurité (`#/customize`, onglet Sécurité) | Doublon confirmé : réglage dans la section Sécurité et bouton dans le Centre. Le Centre ne fournit pas de lien direct vers cet onglet. Ce journal n'est pas le journal d'audit général. |
| Préférences visiteurs | `consent_services.preferences.enabled` | Personnalisation du site > Services et consentement (`#/customize`, onglet Services) | Doublon confirmé : case « Activer le service Préférences » et bouton dans le Centre. Le lien du Centre ouvre actuellement la personnalisation sur l'onglet initial, pas directement l'onglet Services. Les choix individuels du visiteur restent distincts. |

**Résultat de l'inventaire des doublons :** 11 commandes sur 15 disposent d'une commande d'interface dans le Centre et d'un contrôle correspondant dans un écran métier existant (CRM, Premium, Découvrir, liens vidéo, Alertes, demande annonceur, Paiement, Badge Étoile, WhatsApp, Journal de connexions, Préférences). Pour les quatre autres (Commentaires, Avis, Messagerie, Collecte d'audience), aucun second interrupteur d'interface n'a été identifié dans les vues examinées. Ce résultat est limité aux fichiers consultés et devra être confirmé par une recherche exhaustive avant tout déplacement.

### 17.3 Règle de placement à respecter

La règle du propriétaire déjà inscrite aux §12–15 s'applique : **l'écran métier existant reste l'emplacement canonique de sa commande ; le Centre des activations doit afficher l'état en lecture seule et renvoyer vers cet écran**, sauf pour les commandes dont aucun autre écran de réglage n'existe actuellement. Cette règle évite de conserver deux commandes qui écrivent la même source de vérité.

En conséquence, la maquette ne doit pas considérer automatiquement le Centre comme emplacement canonique des 15 commandes. La matrice ci-dessus constitue l'inventaire actuel, pas une autorisation de déplacer ou supprimer les contrôles. Les 4 commandes sans écran métier repéré devront être arbitrées individuellement avant maquette finale.

### 17.4 Dépendances et limites de vérification confirmées

- `main.modules` : les modules CRM, Premium, Commentaires, Avis et Messagerie sont ouverts par défaut tant que leur valeur n'est pas explicitement `false` dans `server/lib/modules.js`. Ne pas modifier cette règle de normalisation pendant une refonte d'interface.
- Paiement : le garde-fou actuel teste seulement la présence de `PAYMENT_PROVIDER`. Le test d'intégration utilise même `PAYMENT_PROVIDER=fake` pour vérifier que la présence suffit à autoriser la bascule dans cet environnement de test. Cela ne prouve ni l'authentification, ni la connectivité, ni un paiement réel ; le statut « prêt » doit donc rester interdit sans vérification supplémentaire.
- WhatsApp : le contrôle vérifie la présence de `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` et `WHATSAPP_TEMPLATE_PREMIUM`. Il ne réalise pas d'envoi de test et ne prouve pas l'approbation ou la délivrabilité du modèle.
- Analytique : `ANALYTICS_ENABLED=false` côté hébergeur bloque la collecte même si le réglage en base est activé. Le consentement individuel d'un compte est une autre règle : les événements peuvent rester comptés anonymement, mais l'identifiant du compte n'est associé qu'après acceptation.
- Journal de connexions : son interrupteur commande `ika_security_log` et les événements de connexion/échec ; il ne remplace pas `ika_moderation_audit` ni les autres journaux d'audit.
- Préférences : le service navigateur est soumis au consentement « Préférences » du visiteur. Activer la disponibilité du service ne vaut pas consentement individuel.
- Historique : la lecture des 30 dernières bascules du Centre n'est pas un historique global des changements de tous les écrans. Une future vue consolidée devra agréger la source d'audit adaptée ou afficher clairement sa portée.

### 17.5 Couverture de tests existante — lecture statique

Le fichier `test/centre-activations.test.js` contient un test d'intégration PostgreSQL qui :
- vérifie le refus pour l'anonyme, le membre et l'ADMIN, et l'accès du Superadmin ;
- vérifie que la lecture du Centre ne modifie aucun réglage ;
- vérifie les états initiaux attendus, les clés inconnues et les valeurs invalides ;
- vérifie le blocage de l'activation Paiement et WhatsApp lorsque les paramètres requis manquent ;
- vérifie l'idempotence et l'aller-retour des interrupteurs ;
- vérifie des effets réels pour CRM, Découvrir et la collecte analytique ;
- vérifie la conservation des autres champs du réglage `main`, l'historique plafonné à 30 entrées, la priorité de la variable d'environnement analytique et l'absence de secret dans la réponse.

Limites de cette couverture :
- le test est ignoré si `DATABASE_URL_TEST` est absent ; nous n'avons pas exécuté ce test pendant cet audit ;
- aucun test de fournisseur réel, d'envoi WhatsApp, de paiement réel ou de recette de production n'est établi par ce fichier ;
- aucun test de non-duplication des commandes entre écrans, de validité des liens de navigation ou de parcours responsive n'a été identifié dans ce test ;
- les effets navigateur détaillés de Préférences et les conséquences métier de toutes les désactivations nécessitent des scénarios complémentaires.

### 17.6 Décisions et tâches restantes avant maquette finale

1. Confirmer le principe de maintien des commandes dans les écrans métier existants et du Centre en lecture seule, conformément à la règle anti-doublon déjà validée.
2. Faire confirmer les 4 commandes dont le Centre est le seul écran d'action repéré : Commentaires, Avis, Messagerie et Collecte d'audience.
3. Corriger dans la future spécification les liens erronés ou incomplets : Paiement vers `#/payment-settings`, Badge Étoile vers `#/star-settings`, Préférences vers l'onglet Services, Journal de connexions vers l'onglet Sécurité.
4. Auditer les contrôles de règles dans `rulesView` pour distinguer les politiques métier et les options avancées, sans les fusionner.
5. Définir les états « configuration présente », « test technique réussi », « service disponible » et « activation autorisée » séparément pour Paiement et WhatsApp.
6. Compléter les tests de navigation, de non-duplication, de rôles, d'effets de désactivation et de confidentialité avant tout développement.

### 17.7 État de cette livraison

- Fichiers applicatifs consultés : `server/services/activations.js`, `public/js/owner/v-activations.js`, `server/routes/index.js`, `server/services/index.js`, `server/lib/modules.js`, `server/lib/account-rules.js`, `server/lib/payment-policy.js`, `server/lib/star-badge-policy.js`, `server/lib/consent-services.js`, `server/config.js`, `server/services/analytics.js`, `server/services/owner-center.js`, `public/js/owner/main.js`, `public/js/owner/v-customize.js`, `public/js/owner/v-modules.js`, `test/centre-activations.test.js`.
- Documentation mise à jour : cette section TASK-021 et la ligne TASK-021 du backlog.
- Code applicatif / SQL / migrations / variables / fournisseurs : **aucun changement**.
- Tests : **non exécutés** dans cette livraison ; seule la lecture statique du test existant a été faite.
- Base de production, Render, Neon, comptes réels et état des interrupteurs en production : **non consultés**.
- PR, fusion et déploiement : **aucun**.

## 18. Décision du propriétaire — emplacement canonique des quatre commandes restantes (02/12/2026)

Le propriétaire valide explicitement le maintien des commandes **Commentaires, Avis, Messagerie et Collecte d'audience** dans le Centre des activations comme emplacements canoniques.

Conséquences documentaires et fonctionnelles :
- Les quatre commandes restent actionnables depuis le Centre des activations ; elles ne sont pas déplacées vers de nouveaux écrans.
- Aucun deuxième interrupteur ne doit être créé dans Personnalisation, Conditions & exceptions ou une autre page.
- Les écrans métier peuvent présenter un état informatif en lecture seule, avec un renvoi vers le Centre, seulement si cela apporte une aide réelle ; aucune seconde écriture de réglage.
- Les autres 11 commandes ayant déjà un écran métier restent gouvernées par leur écran métier canonique. Le Centre affiche leur état et renvoie vers cet écran, sans deuxième commande.
- Cette décision confirme la règle anti-doublon et ne donne aucune autorisation de développement ou de déploiement.

### 18.1 Emplacement canonique confirmé par commande

| Commande | Emplacement canonique | Réglage technique | Écran secondaire |
|---|---|---|---|
| Commentaires | Centre des activations | `main.modules.comments` | Aucun interrupteur secondaire |
| Avis sur les annonceurs | Centre des activations | `main.modules.reviews` | Aucun interrupteur secondaire |
| Messagerie | Centre des activations | `main.modules.messaging` | Aucun interrupteur secondaire |
| Collecte d'audience | Centre des activations | Réglage `analytics_enabled` via le service Analytics ; variable d'environnement `ANALYTICS_ENABLED` reste un verrou technique d'hébergement | Aucun interrupteur secondaire ; consentement individuel conservé séparément |

## 19. Audit des effets de désactivation et des routes — preuves statiques

### 19.1 Commentaires

- Contrôle serveur : `server/lib/modules.js` expose `assertOpen("comments")` ; la coupure est vérifiée sur les routes de création.
- Routes de création repérées dans `server/routes/index.js` : `POST /listings/:id/comments` et `POST /social/:type/:id/comments`.
- La lecture des commentaires de publications sociales reste hors de cette barrière ; les opérations de signalement et les outils de modération restent séparés.
- Effet documenté par le service d'activation : aucun nouveau commentaire ; les commentaires existants restent visibles ; signalement et modération restent ouverts.
- À tester avant livraison : refus HTTP de création sur les deux routes lorsque le module est coupé ; lecture, signalement et modération toujours accessibles selon les droits normaux.

### 19.2 Avis sur les annonceurs

- Contrôle serveur : `reviewsGate` dans `server/routes/index.js`, adossé à `modules.assertOpen("reviews")`.
- Routes d'écriture repérées : `POST /advertisers/:id/reviews` et `POST /reviews/:id/reply`.
- Les routes de lecture des avis, suppression de son propre avis ou de sa réponse, signalement et modération ne sont pas attachées à cette barrière dans les extraits audités.
- Effet documenté : aucun nouvel avis, modification ou réponse ; avis existants visibles ; suppression, signalement et modération restent ouverts.
- À tester avant livraison : création et réponse refusées lorsque coupé ; lecture, suppression, signalement et modération conservés.

### 19.3 Messagerie

- Contrôle serveur : `messagingGate` dans `server/routes/index.js`, adossé à `modules.assertOpen("messaging")`.
- Routes d'envoi repérées : `POST /discover/:id/contact`, `POST /listings/:id/messages` et `POST /me/threads/:id/messages`.
- Les routes de lecture `GET /me/threads` et `GET /me/threads/:id`, ainsi que les opérations de blocage et de signalement, ne sont pas attachées à cette barrière dans les extraits audités.
- Effet documenté : aucun nouvel envoi, y compris « Contacter » dans Découvrir ; les conversations restent lisibles ; blocage et signalement restent ouverts.
- À tester avant livraison : les trois routes d'envoi sont refusées quand coupé ; lecture, blocage et signalement restent possibles.

### 19.4 Collecte d'audience

- Commande canonique : Centre des activations ; écriture par `analytics.setSetting(on)`.
- Le service `server/services/analytics.js` combine deux conditions : variable d'environnement `ANALYTICS_ENABLED` et réglage en base `analytics_enabled`. La variable d'environnement désactivée bloque la collecte, même si le réglage en base est actif.
- Le consentement individuel est distinct : sans acceptation, les événements ne sont pas associés à l'identifiant du compte ; ils peuvent être comptés de manière anonyme si la collecte est activée.
- Effet documenté : plus aucun nouvel événement écrit après désactivation du réglage ; les événements déjà enregistrés restent conservés. Le service utilise une fenêtre de cache d'environ 60 secondes pour le réglage, avec une note de cohérence multi-serveurs pouvant aller jusqu'à une minute.
- À tester avant livraison : aucun nouvel événement après coupure ; la désactivation côté environnement bloque les écritures ; les données existantes restent ; le refus de consentement n'associe pas l'identité du compte.

### 19.5 Autres conséquences sensibles confirmées dans le service d'activation

| Commande | Conséquence de la coupure actuellement documentée | Garde-fou à afficher avant confirmation |
|---|---|---|
| CRM | Leads et fonctions WhatsApp du CRM refusés ; données conservées | Ne pas présenter la coupure comme suppression des leads |
| Premium | Nouvelles demandes, achats et Centre de contrôle fermés ; les abonnements en cours continuent jusqu'à leur échéance | Signaler les abonnements actifs et ne pas les résilier |
| Découvrir | Liste vide et publications refusées | Prévenir que l'espace communautaire n'est plus accessible |
| Liens vidéo | Ajout de nouveaux liens vidéo refusé | Les autres fonctions de Découvrir restent gouvernées par leur propre état |
| Alertes programmées | Création d'alertes et détection de nouvelles correspondances arrêtées | Préciser le devenir des alertes déjà enregistrées ; à vérifier dans le service métier |
| Demande « Devenir annonceur » obligatoire | Tout compte peut publier sans demande préalable ; état annonceur existant conservé | Avertissement renforcé obligatoire : changement de politique d'accès |
| Paiement en ligne | Aucun nouveau paiement démarré ; demandes traitées manuellement ; paiements déjà lancés restent confirmés | Ne pas annuler les paiements initiés |
| Badge Étoile | Nouvelles démarches fermées | Les dossiers déjà ouverts et leur traitement doivent être préservés |
| WhatsApp décision Premium | Notification WhatsApp de décision désactivée ; autres canaux non déclarés désactivés par cette commande | Ne pas confondre avec l'arrêt global de WhatsApp ou du CRM |
| Journal de connexions | Connexions et échecs de connexion ne sont plus journalisés | Avertissement sécurité ; distinguer de l'audit métier général |
| Préférences visiteurs | Service de mémorisation Préférences non proposé au visiteur | Ne pas modifier les choix de consentement déjà enregistrés sans règle dédiée |

**Point à approfondir avant maquette définitive :** pour Alertes programmées et Badge Étoile, vérifier le comportement des alertes déjà créées et des dossiers déjà ouverts dans les services métier. Les descriptions du Centre donnent l'effet de principe, mais ne suffisent pas à prouver chaque traitement différé ou chaque état en attente.

### 19.6 Tests existants et écarts de couverture

Le fichier `test/centre-activations.test.js` :
- vérifie l'autorisation Superadmin et le refus pour les autres rôles ;
- vérifie la lecture sans écriture, les valeurs initiales, les clés inconnues et valeurs invalides ;
- fait un aller-retour d'activation/désactivation et relit l'état pour CRM, Premium, Découvrir, Alertes, liens vidéo, demande annonceur, Badge Étoile, Analytique, Journal de connexions, Préférences, Commentaires, Avis et Messagerie ;
- vérifie des effets réels pour CRM, Découvrir et Analytique ;
- ne contient pas dans ce scénario des tests de routes de création/lecture/suppression spécifiques aux Commentaires, Avis et Messagerie.

Compléments de tests requis avant validation :
1. Commentaires : création annonce + commentaire social refusés ; consultation et signalement maintenus.
2. Avis : nouvel avis et réponse refusés ; consultation, suppression autorisée, signalement et modération maintenus.
3. Messagerie : contact depuis annonce, contact Découvrir et réponse dans fil refusés ; lecture du fil, blocage et signalement maintenus.
4. Collecte : vérification de l'absence d'événement après coupure, respect du verrou environnement, anonymisation sans consentement et conservation des événements antérieurs.
5. Alertes et Badge Étoile : comportement des éléments déjà créés/en attente, tâches planifiées et notifications en cours.
6. Centre : chaque fiche doit exposer l'effet réel de la désactivation, les éléments préservés, les effets différés éventuels et le niveau de confirmation requis.

### 19.7 Statut de l'audit

- Les commandes Commentaires, Avis, Messagerie et Collecte d'audience sont maintenant officiellement maintenues dans le Centre comme emplacements canoniques.
- Les conséquences principales et les routes d'écriture concernées ont été cartographiées par lecture statique.
- Les tests de routes métier complémentaires sont **à créer ou compléter** ; ils n'ont pas été exécutés pendant cette livraison.
- Les comportements différés Alertes / Badge Étoile restent à vérifier.
- Aucun code, SQL, migration, variable d'environnement, secret, fournisseur ou réglage de production modifié.
- Aucune PR, fusion ou mise en production.

## 20. Vérification approfondie des alertes programmées et du Badge Étoile (02/12/2026)

### 20.1 Alertes programmées — comportement réel

Fichiers consultés : `server/services/alerts.js`, `server/services/engagement.js`, `server/services/index.js`, `server/routes/index.js`, `public/js/pages/alertes.js`, `test/alertes-programmees.test.js`, `docs/decisions.md`.

- Le réglage `account_rules.alertsEnabled` est injecté dans le service Engagement via `hooks.alertsEnabled`.
- À la publication d'une annonce, `engagement.onPublished(listingId)` vérifie ce réglage avant de rechercher les annonces correspondant aux recherches enregistrées. Si le réglage est coupé, cette détection et la création de nouvelles notifications de correspondance sont arrêtées.
- La gestion des recherches enregistrées étendues utilise `server/services/alerts.js` et `ika_saved_searches`. La création est refusée quand `alertsEnabled=false`.
- **Écart important :** `update`, `setPaused`, `extend` et `remove` ne vérifient pas `alertsEnabled`. Les utilisateurs peuvent donc encore modifier, mettre en pause/reprendre, prolonger ou supprimer leurs alertes existantes alors que la fonction globale est coupée. Cette possibilité n'est pas nécessairement une erreur : elle peut être utile pour gérer les données conservées, mais doit être affichée explicitement.
- **File d'attente quotidienne :** les annonces déjà placées dans `ika_alert_pending` avant la coupure peuvent encore être envoyées par `engagement.flushDigests()`. Cette fonction vérifie le délai, les préférences et la disponibilité de l'annonce ; elle ne vérifie pas `alertsEnabled`. Ainsi, couper la commande arrête les nouvelles correspondances, mais n'arrête pas forcément l'envoi des notifications quotidiennes déjà en attente.
- Les préférences `INSTANT/DAILY` sont une commande par compte, distincte du réglage global Alertes programmées. Ne pas les fusionner.
- Les routes concernées incluent `GET/POST /me/alerts`, `PUT /me/alerts/:id`, pause, extension, suppression, historique, et les routes de recherche enregistrée/boîte de réception. Le traitement des résumés est déclenché par le service Engagement et sa minuterie serveur.
- Le service `alerts.js` décrit les recherches, leurs dates, leur état et leur historique ; le moteur de correspondance à la publication se trouve dans `engagement.js`, pas dans `alerts.js`.

**Conséquence pour l'interface :** le libellé d'arrêt ne doit pas promettre « aucun envoi » tant que le traitement des éléments déjà en file n'est pas décidé. Afficher séparément : arrêt des nouvelles correspondances, état de la file d'attente, gestion des alertes déjà enregistrées et préférences individuelles.

**Décision du propriétaire validée le 02/12/2026 :** conserver les notifications quotidiennes déjà présentes dans `ika_alert_pending` et suspendre leur envoi tant que `alertsEnabled=false`. Aucune notification en attente ne doit être supprimée. À la réactivation, les éléments conservés peuvent reprendre leur traitement normal, sous réserve de leurs contrôles habituels (délai, préférences et disponibilité de l'annonce). Les préférences individuelles `INSTANT/DAILY` restent distinctes du réglage global. Cette règle est une décision fonctionnelle à implémenter ultérieurement ; elle n'est pas encore présente dans le code audité.

### 20.2 Badge Étoile — comportement réel

Fichiers consultés : `server/services/star-badge.js`, `server/lib/star-badge-policy.js`, `server/routes/index.js`.

- `requireEnabled()` est appliqué à `addDocument` et `submit` : si le Badge Étoile est désactivé, l'annonceur ne peut plus ajouter/remplacer de pièce et ne peut pas soumettre un nouveau dossier.
- La lecture du dossier personnel `mine()` n'est pas bloquée par `enabled=false`.
- Le retrait d'un dossier en constitution ou en attente reste possible via `cancel()` ; cette action supprime les pièces du dossier concerné puis marque le dossier `CANCELLED`. Elle doit donc être expliquée comme une action de l'utilisateur, pas comme un effet automatique de la désactivation globale.
- Les fonctions équipe `listForStaff`, `completeStep`, `undoStep` et `decide` ne vérifient pas `requireEnabled()`. Les dossiers déjà soumis et en attente peuvent donc continuer à être étudiés, validés, approuvés ou refusés alors que le badge est fermé aux nouvelles démarches.
- Les badges déjà approuvés ne sont pas révoqués par le seul changement de `enabled` ; leur validité reste déterminée par leur date `valid_until` et le workflow de révocation existant.
- Les routes publiques repérées sont `GET /star-badge/info`, `GET /star-badge/mine`, `POST /star-badge/documents`, `POST /star-badge/submit`, `POST /star-badge/cancel`. Les routes équipe de consultation et de décision restent distinctes.

**Conséquence pour l'interface :** présenter la désactivation comme « fermer les nouvelles démarches » et préciser que les dossiers déjà soumis continuent leur traitement, que les badges déjà approuvés restent valides jusqu'à leur échéance, et que les dossiers en brouillon ne peuvent plus être complétés tant que le service reste fermé.

### 20.3 Tests et critères d'acceptation supplémentaires

1. Alertes : désactivation bloque les nouvelles correspondances à la publication.
2. Alertes : modifier, suspendre/reprendre, prolonger, supprimer une alerte existante reste possible selon la règle métier qui sera confirmée.
3. Alertes : après désactivation, les notifications déjà présentes dans `ika_alert_pending` sont conservées et leur envoi est suspendu ; après réactivation, leur traitement reprend selon les contrôles habituels.
4. Alertes : les préférences INSTANT/DAILY restent distinctes du réglage global.
5. Badge Étoile : désactivation bloque ajout/remplacement de pièce et soumission d'un nouveau dossier.
6. Badge Étoile : consultation du dossier, retrait volontaire, traitement équipe des dossiers soumis et validité des badges déjà approuvés restent conformes aux règles documentées.
7. Aucune désactivation globale ne supprime de données, ne retire un badge déjà approuvé ou n'annule automatiquement un dossier en attente.

### 20.4 État

- Les comportements ci-dessus sont établis par lecture statique des services et routes ; ils ne sont pas une recette exécutée.
- La règle de traitement de `ika_alert_pending` est désormais décidée par le propriétaire : conservation et suspension pendant la coupure, reprise à la réactivation.
- Le code actuel ne respecte pas encore cette règle puisque `flushDigests()` ne contrôle pas `alertsEnabled` : un correctif ciblé et des tests seront à proposer après la fin de l'audit et une autorisation de développement distincte.
- Aucun code, SQL, migration, configuration, production, PR, fusion ou déploiement modifié.


## 21. Décision du propriétaire — file des notifications quotidiennes (02/12/2026)

- **Décision validée :** option recommandée — conserver les notifications quotidiennes déjà en attente et suspendre leur envoi tant que « Alertes programmées » est désactivé.
- **Conservation :** aucun élément de `ika_alert_pending` ne doit être supprimé du seul fait de la désactivation globale.
- **Suspension :** `engagement.flushDigests()` ne doit pas envoyer les éléments en attente tant que `account_rules.alertsEnabled=false`.
- **Reprise :** après réactivation, les éléments conservés peuvent reprendre leur traitement normal, sous réserve des contrôles métier existants (délai, préférences individuelles et disponibilité de l'annonce).
- **Séparation :** les préférences individuelles `INSTANT/DAILY` ne sont pas modifiées et restent indépendantes de la commande globale.
- **Écart code connu :** la fonction `flushDigests()` ne vérifie actuellement pas `alertsEnabled`. Le comportement validé n'est donc pas encore implémenté.
- **Suite proposée :** après clôture de l'audit des 15 contrôles, préparer un correctif ciblé du traitement des résumés quotidiens et des tests automatisés dédiés, puis demander une autorisation explicite avant toute modification applicative.
- **Aucune exécution technique réalisée :** pas de code, SQL, migration, configuration, production, fournisseur, PR, fusion ou déploiement modifié.


## 22. Reprise d'exécution et première tranche d'implémentation (2026-12-04)

La directive explicite du propriétaire du 2026-12-04 autorise l'implémentation sur `docs/task-021-fiches-instruction`. Elle remplace la restriction documentaire initiale. Aucun merge, déploiement, changement de production, modification de données ou activation commerciale n'est autorisé.

### Changements intégrés

- Six familles validées affichées dans le Centre.
- Seules Commentaires, Avis, Messagerie et Collecte d'audience sont pilotables depuis ce Centre.
- Les onze autres réglages sont en lecture seule avec lien vers leur écran métier ; l'API du Centre refuse leur modification (403).
- États : Désactivé, Configuration requise et Actif — non vérifié. Aucun service actif n'est qualifié de prêt sans preuve.
- Accès aux fiches TASK-021 depuis les entrées ; les formulaires détaillés restent dans leurs écrans métier.
- Protection Superadmin et journal d'audit existants conservés.
- Appels `starBadge.settings(actorId)` alignés sur `main`, sans supprimer l'audit.
- La file `ika_alert_pending` est conservée et sa livraison suspendue lorsque `alertsEnabled=false`, y compris lors d'une livraison forcée par préférence individuelle.

### Tests et limites

- Test d'intégration du Centre adapté : quatre commandes centrales, six familles, onze contrôles en lecture seule et refus 403.
- Test de file quotidienne ajouté : suspension sans lecture ni suppression de la file.
- Tests non exécutés localement ; CI GitHub non encore vérifiée à la date de ce relevé.
- Effets métier complets Commentaires/Avis/Messagerie, reprise de file après réactivation et recette navigateur responsive restent à vérifier.
- Les fournisseurs restent indiqués « configuration présente — non testée » ; aucun appel externe réel n'a été lancé.
- Historique toujours limité aux 30 bascules du Centre, non présenté comme global.

### Git et production

Branche `docs/task-021-fiches-instruction`. Aucun SQL/migration, secret, paramètre d'environnement, fournisseur externe ou donnée de production modifié. Aucun merge ni déploiement.
