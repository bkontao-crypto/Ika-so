# TASK-021 — Centre de contrôle Superadmin : activation hybride des modules

- Date de décision : 2026-12-02
- Décision du propriétaire : **approche C — modèle hybride**
- Statut : **EN COURS — cadrage et intégration documentaire uniquement**
- Autorisation : mise à jour du suivi et formalisation de la décision demandées explicitement. **Aucune autorisation de modifier le code applicatif, le schéma SQL, les paramètres d'environnement, les services externes, les interrupteurs commerciaux, la production, de fusionner ou de déployer.**
- Branche documentaire : `docs/task-021-centre-superadmin-hybride`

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
