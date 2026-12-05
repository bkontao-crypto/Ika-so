# TASK-021 — Centre de contrôle Superadmin : activation hybride des modules

- Date de décision : 2026-12-02
- Décision du propriétaire : **approche C — modèle hybride**
- Statut : **INTÉGRÉ DANS MAIN — RECETTE FONCTIONNELLE FINALE RESTANTE**
- Autorisation initiale : implémentation ciblée, tests et préparation de PR autorisés ; la directive excluait la fusion et le déploiement. **Constat ultérieur : PR #167 a néanmoins été fusionnée le 2026-12-04 à 22:55 UTC. Cette fusion n'a pas été exécutée par cette passation et son initiateur n'est pas établi ici. Aucun déploiement ou changement de production n'est constaté.**
- Branche d'implémentation : `feat/task-021-centre-superadmin` (PR #167 fusionnée ; branche de travail désormais intégrée)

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


## 22. Reprise d'exécution et première tranche d'implémentation (2026-12-04)

La directive explicite du propriétaire du 2026-12-04 autorise l'implémentation sur `feat/task-021-centre-superadmin`, branche créée depuis le `main` actuel après constat que la branche documentaire précédente était en retard de 711 commits. Aucun merge, déploiement, changement de production, modification de données ou activation commerciale n'est autorisé.

### Changements intégrés

- Six familles validées affichées dans le Centre.
- Seules Commentaires, Avis, Messagerie et Collecte d'audience sont pilotables depuis ce Centre.
- Les onze autres réglages sont en lecture seule avec lien direct vers leur écran/onglet métier ; l'API du Centre refuse leur modification (403).
- États : Désactivé, Configuration requise et Actif — non vérifié. Aucun service actif n'est qualifié de prêt sans preuve.
- Accès aux fiches TASK-021 depuis les entrées ; les formulaires détaillés restent dans leurs écrans métier.
- Protection Superadmin et journal d'audit existants conservés.
- Appels `starBadge.settings(actorId)` alignés sur `main`, sans supprimer l'audit.
- La file `ika_alert_pending` est conservée et sa livraison suspendue lorsque `alertsEnabled=false`, y compris lors d'une livraison forcée par préférence individuelle.

### Tests et limites

- Test d'intégration du Centre adapté : quatre commandes centrales, six familles, onze contrôles en lecture seule, liens d'onglets et refus 403.
- Les routes d'écriture Commentaires/Avis/Messagerie sont testées en refus 403 lorsque leur commande centrale est coupée ; l'effet analytique est vérifié par absence de nouvel événement.
- Test de file quotidienne : suspension sans consommation lorsque le réglage est OFF, puis reprise du parcours de lecture après réactivation.
- Test de file quotidienne ajouté : suspension sans lecture ni suppression de la file.
- Tests non exécutés localement ; CI GitHub à contrôler sur la PR issue de cette branche.
- Recette métier complète des lectures/suppressions/signalements maintenus, traitement effectif d'éléments réels en file après réactivation et recette navigateur responsive restent à vérifier.
- Les fournisseurs restent indiqués « configuration présente — non testée » ; aucun appel externe réel n'a été lancé.
- Historique toujours limité aux 30 bascules du Centre, non présenté comme global.

### Git et production

Branche `feat/task-021-centre-superadmin`. Aucun SQL/migration, secret, paramètre d'environnement, fournisseur externe ou donnée de production modifié. Aucun merge ni déploiement.


## 23. Passation après intégration PR #167 (2026-12-05)

### État Git vérifié
- PR #167 `[DRAFT] feat(TASK-021): Centre de contrôle Superadmin hybride` : **fermée et fusionnée**, le 2026-12-04 à 22:55:40 UTC.
- Commit de fusion : `796b9db5b2f67870e95b0385a4c0270528742ffe`.
- La branche d'implémentation `feat/task-021-centre-superadmin` n'est plus disponible comme ref.
- `main` a avancé ensuite ; HEAD observé lors de la passation : `f0cbaf8161e9fd0bd8b88ffc8959974e957a0b10`.
- Contrôle GitHub Actions sur le commit de fusion : run [47442444382](https://github.com/bkontao-crypto/Ika-so/actions/runs/47442444382) **SUCCESS** ; `npm ci`, `npm run stamp-sw:check` et `npm test` tous réussis.
- Important : la directive du propriétaire excluait la fusion. La PR a été fusionnée après le dernier compte rendu. L'initiateur de cette opération n'est pas établi par les éléments consultés. Ne pas en déduire une autorisation de déploiement.

### Fonctionnalités incluses dans la fusion
- Six familles d'activation.
- Quatre commandes centralisées : Commentaires, Avis, Messagerie, Collecte d'audience.
- Onze autres réglages en lecture seule avec liens vers leurs écrans/onglets métiers ; API du Centre refusant leur modification (403).
- États intelligents sans afficher une disponibilité opérationnelle non vérifiée.
- Fiches d'instruction accessibles depuis les entrées du Centre.
- Protections Superadmin et journal d'audit conservés ; Badge Étoile garde `actorId`.
- File `ika_alert_pending` préservée et livraison suspendue si les alertes globales sont OFF ; parcours de reprise après réactivation couvert par test.
- Protection anti-double soumission des commandes.

### Vérifications restantes — ne pas déclarer TASK-021 définitivement close
1. Recette navigateur réelle sur mobile et ordinateur.
2. Confirmer dans l'interface les quatre commandes et les onze liens métier.
3. Vérifier les effets métier non destructifs pendant les coupures (lecture, suppression, signalement, traitements déjà engagés).
4. Confirmer avec des éléments réels en file que les alertes reprennent après réactivation, sans perte ni doublon.
5. Contrôler l'historique et les états d'indisponibilité dans l'interface.

### Sécurité / limites
- Le run CI réussi porte sur le commit de fusion ; ne vaut pas recette navigateur ni preuve de configuration des fournisseurs externes.
- Aucun appel fournisseur réel, aucune migration SQL et aucune modification de données de production n'ont été effectués dans ce travail.
- Aucun déploiement n'est constaté. **Ne pas déployer ni modifier la production sans autorisation explicite.**


## 24. Recette ciblée après fusion — 2026-12-05

### Vérifications GitHub et CI
- PR #167 confirmée fermée/fusionnée ; commit : `796b9db5b2f67870e95b0385a4c0270528742ffe`.
- Run #47442444382 SUCCESS ; `npm ci`, `npm run stamp-sw:check`, `npm test` réussis.
- Logs du job : **931 tests réussis, 0 échec, 0 ignoré**. Le test d'intégration PostgreSQL du Centre (droits, lecture sans écriture, effets, garde-fous, historique) a été exécuté et réussi (test 111).
- PR #170 reste ouverte en brouillon ; aucune fusion ni déploiement effectué par cette recette.

### Résultats de la revue statique
- Six familles présentes et alimentées ; quatre commandes centrales : Commentaires, Avis, Messagerie, Collecte d'audience.
- Onze contrôles supplémentaires exposés en lecture seule ; API du Centre refuse leurs écritures (403). Liens vers Personnalisation (apparence/sécurité/services), Conditions & exceptions, Paiements et Confiance.
- Tests : accès sans session 401 ; utilisateur non Superadmin 403 ; quatre commandes centrales relues après bascule ; trois routes d'écriture communautaires refusées quand OFF ; collecte analytique sans nouvel événement après coupure ; historique limité aux 30 dernières bascules du Centre.
- Protections Superadmin conservées dans le service. Anti-double soumission : verrou local `busy` et bouton désactivé pendant confirmation/requête ; aucun test dédié de concurrence multi-requêtes identifié.
- États actifs : « Actif — non vérifié ». Le backend n'attribue pas « Prêt à fonctionner ». Pas de statut fournisseur « erreur » distinct ; l'erreur de chargement passe par le composant générique de page.
- Suspension alertes : CI vérifie le retour `suspended` sans lecture de file lorsque OFF, puis le chemin de lecture après ON. Pas de scénario complet avec alertes réellement en attente, insertion effective et contrôle de doublon après livraison.

### Anomalie corrigée séparément
- `public/js/owner/v-activations.js` pointait vers la branche supprimée `feat/task-021-centre-superadmin` pour la fiche d'instruction. Correction préparée sur `fix/task-021-instruction-link-2026-12-05`, vers la fiche sur `main`, dans une PR brouillon distincte ; non fusionnée.

### Recette non réalisée / réserves
- Aucun navigateur mobile ou ordinateur : responsive, liens réellement cliquables et interactions visuelles non vérifiés.
- Aucun fournisseur SMS/e-mail/WhatsApp/paiement/Mapbox testé ; les indicateurs prouvent uniquement la présence de configuration.
- Aucun jeu de vraies alertes en attente manipulé ; aucune donnée réelle modifiée.
- Lecture des commentaires/avis/messages, suppression, signalement et opérations engagées pendant coupure : recette métier complète non réalisée ; seules les protections des nouvelles écritures sont testées pour les trois commandes.
- Aucun accès Render/Neon/production, aucune migration, aucun déploiement.

### Décision de recette
- Intégration et tests automatisés : **RÉUSSIS**.
- Recette complète TASK-021 : **NON TERMINÉE** tant que la recette navigateur, le scénario de reprise avec file réelle et les effets métier en coupure ne sont pas contrôlés.

## 25. Suite de la recette — 2026-12-05 (itération 2)
- Relecture de `server/services/engagement.js` : verrou transactionnel PostgreSQL advisory ; contrôle du réglage global avant lecture de la file ; suppression des lignes prises et création de la notification interne dans la même transaction ; canaux externes appelés après validation de transaction.
- Constat de couverture : l'ancien test de reprise utilisait une file vide et ne prouvait donc ni conservation d'un élément en attente ni livraison sans doublon.
- Test complémentaire ajouté sur branche `test/task-021-alert-queue-resume-2026-12-05` : simule une ligne en attente, vérifie qu'elle reste présente OFF, est consommée et crée une notification ON, puis qu'un second passage ne crée pas de doublon.
- PR #172 ouverte en brouillon. Au contrôle du 2026-12-05, aucun run CI ni statut de vérification n'est encore remonté pour son commit `521f83e202a6f01467d785388d94157c762982b8` ; résultat du test **non vérifié** tant que la CI n'a pas tourné.
- Limite explicite : le nouveau test utilise un dépôt transactionnel simulé. Il renforce le scénario unitaire mais ne remplace pas le test d'intégration PostgreSQL avec données réelles en base de test.
- PR #171 : correction de lien confirmée dans le diff ; CI/statuts toujours absents au dernier contrôle. PR #170 demeure brouillon non fusionnée.
- Aucun accès navigateur disponible dans cette session ; recette visuelle mobile/ordinateur et fournisseurs externes restent non vérifiés.

### Résultats CI complémentaires — 2026-12-05
- PR #171 : les deux exécutions GitHub Actions sont terminées avec succès ; chacune rapporte 931 tests, 931 réussis, 0 échec, 0 ignoré. La correction du lien est donc validée par CI, mais la PR reste en brouillon et non fusionnée.
- PR #172 : deux jobs GitHub Actions sont encore `in_progress` au dernier contrôle (run #47457924040 et #47457910963). Aucun résultat de test final ne peut encore être annoncé.
- Les deux PR restent ouvertes en brouillon ; aucune fusion effectuée.

## 26. Correction CI du test de reprise — 2026-12-05
- Les deux jobs CI du commit initial de PR #172 ont échoué uniquement au nouveau test 86 : assertion erronée sur `notifications[0][2]`, qui correspond au titre SQL et non au type `SEARCH_DIGEST` (littéral dans la requête). Les deux exécutions : 931 réussites / 1 échec sur 932 tests.
- Assertion corrigée : vérification du titre généré et du littéral `SEARCH_DIGEST` dans la requête d'insertion.
- Nouveau commit : `0747ae3345a7ab589e76fcb747c8fba0b2a032e3`. Résultat CI du nouveau commit en attente ; ne pas considérer le test validé avant deux jobs verts.
- PR #172 demeure en brouillon et non fusionnée. Le scénario reste simulé ; une intégration PostgreSQL avec données en attente est toujours requise.


## 27. Test d'intégration PostgreSQL de la reprise — 2026-12-05
- PR #172 : correction de l'assertion confirmée par les deux jobs CI ; chacun rapporte 932/932 réussis, 0 échec, 0 ignoré. Le scénario de PR #172 reste un test simulé.
- PR #173 : test d'intégration ajouté dans `test/alert-digest-postgres.test.js`. Il utilise uniquement `DATABASE_URL_TEST`, vérifie que le nom de la base contient `test`, crée une base jetable propre au processus, applique les migrations, insère un utilisateur/profil/annonce/élément en attente, vérifie suspension sans perte, reprise avec notification `SEARCH_DIGEST`, puis second passage sans doublon ; la base jetable est supprimée en `finally`.
- PR #173 : brouillon ouvert, CI en cours au dernier contrôle. Résultat à confirmer avant de valider la recette.
- Risque résiduel à contrôler après CI : le job doit effectivement disposer de `DATABASE_URL_TEST` ; si absent, le test est ignoré avec motif explicite. Vérifier le compteur `skipped` et le log de test.
- Toujours pas de recette navigateur mobile/ordinateur ni fournisseurs externes. Aucun merge, déploiement ou accès production.


## 28. Résultat du test PostgreSQL de reprise — 2026-12-05
- PR #173, commit `fecef68ddb41d847b5607b61a20fe7e062e9bafe` : les deux jobs CI sont terminés avec succès.
- Chaque job rapporte `# tests 932`, `# pass 932`, `# fail 0`, `# skipped 0`.
- Les logs confirment `DATABASE_URL_TEST` présent et le sous-test d'intégration exécuté (test 82), sans skip. Le scénario PostgreSQL avec base jetable est validé en CI : conservation OFF, reprise ON, notification interne, absence de doublon au passage suivant.
- PR #173 reste en brouillon et non fusionnée. Cette validation n'est pas une recette navigateur ni un test de fournisseur externe.
- Aucune production, migration réelle ou déploiement touché.
