CAHIER D'ORDONNANCE TECHNIQUE

IKA SÔ MANAGER PRO

Refonte complète du système économique, commercial et financier

Version : 1.0
Date : 28 novembre 2026
Dépôt GitHub : https://github.com/bkontao-crypto/Ika-so
Branche de référence : main
Destinataire : Agent IA chargé du développement
Langue de travail : Français
Type de mission : Audit, adaptation, intégration et livraison complète.

---

0. DIRECTIVE GÉNÉRALE ET AUTORISATION

Tu es chargé de réaliser l'intégration complète du système économique et commercial d'IKA SÔ Manager PRO.

Il ne s'agit pas de créer une nouvelle plateforme ni de remplacer l'application actuelle.

Ta mission consiste à examiner l'existant, réutiliser les fonctionnalités déjà développées, corriger les insuffisances et intégrer les nouvelles fonctionnalités dans l'architecture actuelle.

Le résultat attendu est un système économique centralisé, modulaire, sécurisé, configurable et évolutif, capable de fonctionner dans plusieurs pays africains.

0.1. Décision fondamentale du propriétaire

Les douze sources de revenus proposées ont été validées dans leur principe.

Cependant, une décision est obligatoire :

TOUTES LES FONCTIONNALITÉS DE MONÉTISATION DOIVENT ÊTRE DÉSACTIVÉES PAR DÉFAUT AU LANCEMENT.

Cette règle concerne notamment :

- Les publications payantes.
- Les abonnements commerciaux.
- Les annonces sponsorisées.
- Les commissions sur les locations.
- Les commissions sur les ventes.
- La vente de contacts qualifiés.
- Les vérifications immobilières payantes.
- Les visites payantes.
- Les publicités commerciales.
- Les prestations professionnelles payantes.
- Le programme des apporteurs d'affaires.
- La gestion immobilière payante.

Aucune fonctionnalité payante ne doit devenir active automatiquement à la suite d'une migration, d'un redémarrage du serveur, d'une mise à jour ou d'une création de compte.

Le Superadmin devra activer individuellement les fonctionnalités lorsqu'il décidera de leur lancement.

0.2. Règle de priorité

En cas de conflit entre une nouvelle fonctionnalité et un fonctionnement existant :

1. Préserver les fonctionnalités existantes.
2. Préserver les données des utilisateurs.
3. Préserver les paiements et abonnements historiques.
4. Préserver les permissions actuelles.
5. Préserver les interfaces déjà fonctionnelles.
6. Adapter progressivement les fonctionnalités.
7. Ne jamais supprimer une fonctionnalité existante sans justification et autorisation.

0.3. Interdiction des développements superficiels

Ne livre pas simplement :

- Des boutons sans logique.
- Des pages de démonstration.
- Des tableaux contenant des données fictives.
- Des statistiques calculées avec des valeurs statiques.
- Des formulaires qui n'enregistrent rien.
- Des fonctionnalités simulées présentées comme opérationnelles.
- Des paramètres qui changent visuellement sans effet réel côté serveur.

Chaque fonctionnalité livrée doit être réellement reliée à sa base de données, ses routes backend, ses permissions, ses règles métier et ses tests.

---

1. MISSION PRINCIPALE

Transformer IKA SÔ en une plateforme immobilière disposant d'un véritable système économique.

La plateforme doit permettre à IKA SÔ de gagner de l'argent grâce aux activités immobilières tout en offrant des possibilités commerciales aux agences, propriétaires professionnels et partenaires indépendants.

Le système doit permettre :

1. La publication gratuite ou payante.
2. Les abonnements professionnels.
3. La promotion des annonces.
4. Les commissions sur les locations.
5. Les commissions sur les ventes.
6. La commercialisation des demandes immobilières qualifiées.
7. Les prestations de vérification.
8. L'organisation de visites payantes.
9. La publicité commerciale.
10. La vente de services professionnels.
11. La rémunération des apporteurs d'affaires.
12. La gestion immobilière professionnelle.

Toutes ces activités devront être pilotées depuis un centre économique centralisé dans le Owner Center.

---

2. AUDIT OBLIGATOIRE DU DÉPÔT

Avant toute modification, examiner le dépôt GitHub :

https://github.com/bkontao-crypto/Ika-so

Ne pas supposer que les informations historiques correspondent encore exactement à l'état du dépôt.

Commencer par vérifier :

- Le dernier commit de main.
- Les branches existantes.
- L'organisation des dossiers.
- Les migrations réellement présentes.
- Les routes backend.
- Les services métier.
- Les interfaces du Owner Center.
- Les systèmes d'authentification.
- Les permissions.
- Les systèmes de paiement.
- Les systèmes d'abonnement.
- Les factures.
- Les remboursements.
- Le CRM.
- Les partenaires existants.
- Les notifications.
- Les tests automatisés.

2.1. Fichiers et fonctionnalités à examiner prioritairement

Examiner notamment, si ces fichiers existent toujours :

- "server/services/payments.js"
- "server/lib/payment-policy.js"
- "server/payments/providers.js"
- "server/payments/cinetpay.js"
- "server/payments/paydunya.js"
- "server/services/partners.js"
- "server/services/premium-requests.js"
- "server/services/superadmin-settings.js"
- "server/services/featured-requests.js"
- "server/routes/index.js"
- "public/js/owner/main.js"
- "public/js/owner/v-modules.js"

Examiner également les migrations historiques relatives à :

- Paiements.
- Offres commerciales.
- Premium.
- Sponsoring.
- CRM.
- Partenaires.
- Réglages du Superadmin.
- Demandes de mise à la une.
- Demandes Premium.
- Permissions.
- Exceptions et règles commerciales.

Les migrations historiquement identifiées comprennent notamment les séries 008, 029, 030, 041, 043, 044, 057, 062, 064, 070, 071 et 077.

Vérifier leur présence et leur contenu réel avant de les réutiliser.

2.2. Livrable de l'audit

Créer un document :

"AUDIT_SYSTEME_ECONOMIQUE.md"

Pour chaque fonctionnalité, indiquer :

Élément| Description attendue
Fonctionnalité| Nom
État actuel| Existant, incomplet, absent ou défectueux
Fichiers concernés| Routes, services, interfaces
Tables concernées| Structures de base de données
Réutilisation| Ce qui peut être conservé
Adaptation| Ce qui doit être modifié
Création| Ce qui manque
Risques| Risques techniques et métier
Tests| Vérifications nécessaires

Ne pas commencer une réécriture avant d'avoir terminé cette cartographie.

---

3. ARCHITECTURE ÉCONOMIQUE CENTRALE

Créer ou adapter une couche métier centralisée appelée :

"Monetization Manager"

Cette couche doit être l'intermédiaire obligatoire entre les fonctionnalités de la plateforme et les mécanismes de facturation.

Elle ne doit pas remplacer le système de paiement existant.

Elle doit s'y connecter.

3.1. Responsabilités

Le Monetization Manager doit :

1. Identifier le service demandé.
2. Identifier le compte utilisateur.
3. Identifier la catégorie du compte.
4. Identifier le pays.
5. Vérifier les autorisations.
6. Vérifier l'activation générale de la monétisation.
7. Vérifier l'activation du module.
8. Vérifier les règles spécifiques du compte.
9. Identifier le produit commercial correspondant.
10. Déterminer le tarif applicable.
11. Vérifier la devise.
12. Vérifier la durée et les conditions.
13. Autoriser ou refuser la création d'une commande.
14. Transmettre la commande au système de paiement existant.

Toutes les vérifications doivent être effectuées côté serveur.

Il est interdit de faire confiance à un prix, une commission ou un statut transmis directement par le navigateur.

3.2. Hiérarchie des activations

Prévoir quatre niveaux de contrôle :

Niveau 1 : activation générale

Permet de désactiver toute la monétisation de la plateforme.

Niveau 2 : activation par module

Permet d'activer ou de désactiver individuellement les douze sources de revenus.

Niveau 3 : activation par catégorie de compte

Permet de définir les comptes autorisés à utiliser chaque module.

Catégories initiales à examiner dans l'application :

- Compte standard.
- Compte annonceur.
- Compte agence.
- Compte Premium.
- Compte propriétaire professionnel.
- Compte partenaire.
- Compte administrateur.

Ne pas inventer de nouveaux types de comptes si des catégories équivalentes existent déjà. Faire correspondre les règles avec le système actuel.

Niveau 4 : activation par produit, pays et période

Permet de désactiver un produit commercial particulier sans désactiver tout son module.

Exemple :

Les abonnements agences peuvent être activés au Mali, mais rester désactivés dans les autres pays.

3.3. Règle logique d'autorisation

Un service payant ne peut fonctionner que si toutes les conditions applicables sont satisfaites :

- Monétisation générale active.
- Module actif.
- Catégorie de compte autorisée.
- Produit actif.
- Pays autorisé.
- Configuration tarifaire valide.
- Conditions commerciales acceptées.

Si une seule condition obligatoire échoue, le service payant est refusé.

Les fonctionnalités gratuites déjà existantes doivent continuer à fonctionner indépendamment, selon leurs propres permissions.

3.4. Valeurs initiales obligatoires

Pour une nouvelle installation ou une nouvelle migration :

- Monétisation générale : FALSE.
- Tous les modules : FALSE.
- Tous les produits commerciaux payants : INACTIFS.
- Toutes les règles payantes par compte : INACTIVES.
- Programme partenaires rémunéré : INACTIF.
- Commissions : INACTIVES.
- Retraits : INACTIFS.
- Vente de contacts : INACTIVE.
- Visites payantes : INACTIVES.

Aucun tarif ne doit être rendu applicable sans activation explicite.

Ne jamais réinitialiser les configurations déjà validées lors d'une mise à jour.

---

4. MODULE 1 — PUBLICATION PAYANTE DES ANNONCES

4.1. Objectif

Permettre aux propriétaires, agences et annonceurs de choisir une formule de publication.

Types de biens concernés :

- Maisons à louer.
- Maisons à vendre.
- Appartements.
- Terrains à vendre.
- Terrains à louer.
- Locaux commerciaux.
- Bureaux.
- Immeubles.
- Autres biens pris en charge par l'application.

4.2. Formules commerciales

Prévoir un catalogue configurable :

- Publication gratuite.
- Publication classique.
- Publication professionnelle.
- Publication Premium.

Tarifs de référence proposés :

Formule| Tarif indicatif
Gratuite| 0 FCFA
Classique| 1 000 FCFA
Professionnelle| 2 500 FCFA
Premium| 5 000 FCFA

Ces tarifs ne doivent pas être inscrits en dur dans le code.

4.3. Fonctionnement

1. L'utilisateur crée son annonce.
2. Le système vérifie son type de compte.
3. Le système vérifie ses quotas gratuits.
4. Il affiche les formules autorisées.
5. L'utilisateur sélectionne une formule.
6. Le système calcule le prix depuis le catalogue.
7. Une commande est créée.
8. Le paiement est demandé si nécessaire.
9. La confirmation du paiement est vérifiée.
10. L'annonce est publiée selon les règles existantes.

Si la monétisation est désactivée, le parcours gratuit actuel doit rester intact.

4.4. Configuration Superadmin

Prévoir :

- Prix.
- Durée de publication.
- Quota gratuit.
- Nombre maximal d'annonces.
- Types de biens concernés.
- Catégories de comptes autorisées.
- Pays concernés.
- Activation individuelle.

---

5. MODULE 2 — ABONNEMENTS DES AGENCES

5.1. Objectif

Permettre aux agences de souscrire à des offres professionnelles.

Formules indicatives :

- Standard : 5 000 FCFA/mois.
- Professionnelle : 15 000 FCFA/mois.
- Entreprise : 30 000 FCFA/mois.

Les durées doivent pouvoir être mensuelles, trimestrielles, semestrielles et annuelles.

5.2. Avantages configurables

Chaque offre peut comprendre :

- Nombre maximal d'annonces.
- Nombre d'agents.
- Nombre de comptes collaborateurs.
- Accès aux statistiques.
- Gestion des annonces.
- Gestion des contacts.
- Gestion des demandes.
- Outils de communication.
- Visibilité de l'agence.
- Rapports.
- Fonctions supplémentaires.

Le catalogue des offres doit être entièrement administrable.

5.3. Gestion des abonnements

Créer les états nécessaires :

- En attente de paiement.
- Actif.
- Expirant prochainement.
- Expiré.
- Suspendu.
- Résilié.
- Remboursé, si applicable.

Prévoir :

- Renouvellement manuel.
- Renouvellement automatique uniquement si le fournisseur et le consentement le permettent.
- Changement de formule.
- Historique.
- Notifications.
- Suspension contrôlée.
- Gestion des périodes de grâce si configurées.

Ne jamais supprimer les données d'une agence en raison de l'expiration d'un abonnement.

Les données et annonces historiques doivent rester conservées selon les règles existantes.

---

6. MODULE 3 — ANNONCES SPONSORISÉES

6.1. Objectif

Permettre de payer pour augmenter la visibilité d'une annonce.

Formules indicatives :

Durée| Prix
3 jours| 1 000 FCFA
7 jours| 2 000 FCFA
15 jours| 3 500 FCFA
30 jours| 5 000 FCFA

6.2. Emplacements

Prévoir la possibilité de sélectionner :

- Page d'accueil.
- Première position.
- Rubrique recommandée.
- Ville.
- Quartier.
- Catégorie de bien.

6.3. Gestion

Chaque campagne doit posséder :

- Identifiant.
- Annonce concernée.
- Bénéficiaire.
- Produit acheté.
- Date de début.
- Date de fin.
- Prix.
- Statut de paiement.
- Statut de diffusion.
- Historique.

Les campagnes doivent commencer et se terminer automatiquement.

Une annonce payante ne doit pas obtenir automatiquement un badge de vérification.

Les systèmes de mise en avant existants doivent être adaptés et non dupliqués.

---

7. MODULE 4 — COMMISSIONS SUR LES LOCATIONS

7.1. Objectif

Permettre à IKA SÔ de percevoir une rémunération lorsqu'une location est effectivement conclue grâce à la plateforme.

Exemple indicatif :

- Loyer : 100 000 FCFA.
- Taux : 5 %.
- Commission théorique : 5 000 FCFA.

7.2. Fonctionnement

Créer un dossier de transaction locative comprenant :

- Annonce.
- Propriétaire.
- Locataire.
- Agence éventuelle.
- Partenaire éventuel.
- Montant du loyer.
- Date de conclusion.
- Montant de commission.
- Bénéficiaires.
- Statut de validation.
- Justificatifs nécessaires.

7.3. Règles

Une commission ne doit pas être exigée uniquement parce qu'un utilisateur a consulté une annonce.

Il faut :

- Une base contractuelle.
- Une attribution commerciale identifiable.
- Une déclaration ou confirmation de conclusion.
- Une validation conforme aux règles du service.

Le Superadmin pourra configurer :

- Taux fixe ou pourcentage.
- Payeur.
- Bénéficiaire.
- Date d'exigibilité.
- Conditions d'annulation.
- Règles de remboursement.

---

8. MODULE 5 — COMMISSIONS SUR LES VENTES

8.1. Objectif

Permettre à IKA SÔ de percevoir une commission sur les ventes de terrains, maisons, appartements et immeubles.

Exemple :

- Prix déclaré : 10 000 000 FCFA.
- Commission indicative : 0,5 %.
- Commission théorique : 50 000 FCFA.

8.2. Dossier de vente

Chaque vente doit posséder :

- Identifiant unique.
- Annonce d'origine.
- Vendeur.
- Acheteur.
- Agence.
- Partenaire apporteur.
- Prix déclaré.
- Devise.
- Date de vente.
- Justificatifs.
- Commission calculée.
- Répartition.
- Statut de vérification.
- Historique des décisions.

8.3. Validation

Prévoir les statuts :

- Déclarée.
- En vérification.
- En attente de justificatif.
- Validée.
- Contestée.
- Annulée.
- Commission exigible.
- Commission réglée.

Aucune commission ne doit être automatiquement considérée comme due sur une simple déclaration non vérifiée.

Les procédures doivent respecter la réglementation du pays concerné.

---

9. MODULE 6 — CONTACTS QUALIFIÉS ET LEADS

9.1. Objectif

Commercialiser des opportunités immobilières auprès des agences et professionnels autorisés.

Exemple :

Un utilisateur recherche une maison à Bamako avec un budget de 100 000 FCFA.

Il peut renseigner :

- Type de bien.
- Ville.
- Quartier.
- Budget minimum.
- Budget maximum.
- Nombre de chambres.
- Caractéristiques.
- Délai de recherche.
- Coordonnées.

9.2. Consentement

Le partage commercial des coordonnées doit être soumis à un consentement clair.

Enregistrer :

- Identifiant du demandeur.
- Date.
- Version du texte accepté.
- Finalité du partage.
- Catégories de destinataires autorisées.
- Retrait du consentement.
- Historique des changements.

Ne jamais commercialiser les coordonnées d'une personne qui n'a pas accepté leur partage.

9.3. Formules indicatives

- Demande simple : 500 FCFA.
- Demande qualifiée : 1 000 FCFA.
- Demande prioritaire : 2 000 FCFA.

9.4. Contrôle de commercialisation

Prévoir :

- Nombre maximal de bénéficiaires.
- Expiration.
- Historique des accès.
- Protection contre les doubles facturations.
- Contrôle de la qualité.
- Signalement d'un contact invalide.
- Remboursement ou avoir selon les conditions.

L'accès aux coordonnées ne doit être accordé qu'après paiement confirmé et consentement valide.

---

10. MODULE 7 — VÉRIFICATION DES BIENS ET DES PROPRIÉTAIRES

10.1. Services proposés

- Vérification d'identité.
- Vérification documentaire.
- Vérification d'agence.
- Inspection physique.
- Dossier de vérification complet.

Tarifs indicatifs :

Service| Prix
Identité| 2 000 FCFA
Documents| 5 000 FCFA
Agence| 5 000 FCFA
Inspection| 10 000 FCFA
Dossier complet| 20 000 FCFA

10.2. Gestion

Chaque demande doit comprendre :

- Demandeur.
- Bien concerné.
- Documents transmis.
- Type de vérification.
- Prestataire responsable.
- Date de demande.
- Date de traitement.
- Résultat.
- Justificatifs.
- Statut.
- Historique.

10.3. Badges

Prévoir des niveaux clairement distincts :

- Identité vérifiée.
- Documents examinés.
- Visite effectuée.
- Agence vérifiée.
- Vérification foncière effectuée par un professionnel habilité, lorsque cela est possible.

Ne jamais afficher « propriété juridiquement garantie » sans base légale et contrôle compétent.

---

11. MODULE 8 — RÉSERVATION ET VISITES PAYANTES

11.1. Fonctionnement

1. Le chercheur sélectionne une annonce.
2. Il demande une visite.
3. Le propriétaire ou l'agence reçoit la demande.
4. Une date est proposée.
5. La visite est confirmée.
6. Le service payant est éventuellement proposé.
7. Le paiement est confirmé.
8. La visite est enregistrée.

Tarifs indicatifs :

- Organisation de visite : 2 000 FCFA.
- Visite accompagnée : 5 000 FCFA.

11.2. Gestion

Prévoir :

- Disponibilités.
- Calendrier.
- Demandes.
- Confirmations.
- Annulations.
- Prestataire.
- Paiements.
- Remboursements.
- Historique.

Les frais de visite ne doivent pas être imposés sans information préalable.

---

12. MODULE 9 — PUBLICITÉ COMMERCIALE

12.1. Objectif

Permettre aux entreprises de diffuser leurs publicités sur IKA SÔ.

Annonceurs possibles :

- Banques.
- Assurances.
- Construction.
- Matériaux.
- Architectes.
- Décoration.
- Déménagement.
- Équipements immobiliers.

12.2. Formules indicatives

- Petite bannière : 10 000 FCFA/mois.
- Bannière standard : 25 000 FCFA/mois.
- Bannière Premium : 50 000 FCFA/mois.
- Partenaire principal : 100 000 FCFA/mois.

12.3. Gestion des campagnes

Chaque campagne doit comprendre :

- Annonceur.
- Création graphique.
- Emplacement.
- Dates.
- Prix.
- Statut.
- Paiement.
- Impressions.
- Clics.
- Statistiques.
- Historique.

Prévoir une validation administrative avant diffusion.

Les publicités doivent être identifiables comme telles.

---

13. MODULE 10 — SERVICES PROFESSIONNELS

Créer un catalogue de services complémentaires :

- Photographie immobilière.
- Vidéo immobilière.
- Visite virtuelle.
- Rédaction d'annonce.
- Estimation.
- Accompagnement administratif.
- Assistance à la location.
- Gestion de biens.

Chaque service doit posséder :

- Nom.
- Description.
- Prestataire.
- Prix.
- Pays.
- Disponibilité.
- Délai.
- Conditions.
- Commande.
- Paiement.
- Statut d'exécution.
- Évaluation éventuelle.

Les services doivent être activables individuellement.

---

14. MODULE 11 — PROGRAMME DES APPORTEURS D'AFFAIRES

14.1. Objectif

Créer un réseau de partenaires indépendants capables d'apporter des propriétaires, des acheteurs, des locataires et des agences à IKA SÔ.

Il ne faut pas confondre ce programme avec l'annuaire des partenaires commerciaux déjà existant.

L'annuaire et le programme de rémunération doivent conserver des responsabilités distinctes.

14.2. Inscription

Un candidat pourra demander à devenir partenaire.

Informations :

- Nom.
- Téléphone.
- E-mail.
- Pays.
- Ville.
- Adresse éventuelle.
- Type d'activité.
- Pièces justificatives nécessaires.
- Moyen de paiement autorisé.
- Acceptation du règlement.

L'inscription doit être soumise aux contrôles et validations prévus.

14.3. Identifiant personnel

Chaque partenaire doit disposer :

- D'un identifiant unique.
- D'un lien de recommandation.
- D'un code de parrainage.
- D'un espace personnel.

14.4. Activités rémunérables

Exemples de barèmes configurables :

Activité| Rémunération indicative
Propriétaire vérifié apporté| 1 000 FCFA
Agence cliente apportée| 5 000 FCFA
Acheteur qualifié apporté| 2 000 FCFA
Location conclue| 5 000 FCFA
Vente conclue| Barème configurable

Ces tarifs sont des exemples et ne doivent pas être inscrits en dur.

14.5. Attribution

Pour chaque apport :

- Partenaire.
- Prospect.
- Date.
- Origine.
- Activité.
- Bien éventuel.
- Justificatifs.
- Statut.
- Commission potentielle.
- Historique.

Prévoir une durée de validité de l'attribution configurable.

En cas de plusieurs apporteurs pour un même prospect, appliquer une règle de priorité déterministe et enregistrer la décision.

Prévoir une procédure de contestation.

14.6. Interdiction des rémunérations pyramidales

La rémunération doit être liée à une prestation réelle ou à un résultat commercial vérifiable.

Aucune rémunération ne doit être versée simplement parce qu'un partenaire recrute un autre partenaire.

Ne pas créer de commissions multiniveaux automatiques.

14.7. Tableau de bord partenaire

Créer un espace contenant :

- Identifiant.
- Lien de recommandation.
- Propriétaires apportés.
- Acheteurs apportés.
- Locataires apportés.
- Agences apportées.
- Dossiers en cours.
- Transactions attribuées.
- Commissions en attente.
- Commissions validées.
- Commissions bloquées.
- Paiements reçus.
- Historique.

---

15. MODULE 12 — GESTION IMMOBILIÈRE PROFESSIONNELLE

15.1. Objectif

Proposer aux propriétaires et gestionnaires un outil de gestion de leurs biens.

Fonctionnalités :

- Gestion de plusieurs biens.
- Fiches locataires.
- Contrats.
- Loyers.
- Échéances.
- Paiements déclarés.
- Dépenses.
- Historique.
- Alertes.
- Logements disponibles.
- Rapports.

15.2. Formules indicatives

- Propriétaire individuel : gratuit limité.
- Propriétaire Plus : 3 000 FCFA/mois.
- Gestionnaire immobilier : 10 000 FCFA/mois.
- Gestionnaire professionnel : 20 000 FCFA/mois.

Le système devra permettre de définir les quotas et droits associés à chaque formule.

Ne pas confondre le suivi des paiements de loyers avec un service de conservation de fonds ou de paiement réglementé.

---

16. CATALOGUE COMMERCIAL CENTRAL

Créer ou adapter un catalogue unique des produits et services commerciaux.

Chaque produit doit posséder :

- Identifiant.
- Code unique.
- Nom.
- Description.
- Module.
- Type de compte autorisé.
- Pays.
- Devise.
- Prix.
- Mode de tarification.
- Durée.
- Quantité éventuelle.
- Conditions.
- Statut.
- Dates de validité.

Le catalogue doit être administrable depuis le Owner Center.

Ne pas inscrire les tarifs dans les fichiers JavaScript frontend.

Les prix transmis par le client ne sont jamais considérés comme fiables.

Enregistrer une photographie du prix et des conditions au moment de la commande afin de préserver l'historique commercial.

---

17. SYSTÈME CENTRAL DE COMMANDES

Toutes les ventes de services doivent passer par un mécanisme commun.

17.1. Cycle d'une commande

1. Sélection du produit.
2. Vérification des droits.
3. Vérification du module.
4. Calcul du prix serveur.
5. Affichage des conditions.
6. Acceptation.
7. Création de commande.
8. Création de la demande de paiement.
9. Confirmation du fournisseur.
10. Validation de la commande.
11. Activation du service.
12. Génération de facture.
13. Écriture financière.
14. Notification.

17.2. Statuts

Prévoir notamment :

- Brouillon.
- En attente.
- Paiement initié.
- Paiement confirmé.
- Échec.
- Annulée.
- Remboursement demandé.
- Remboursée.
- Service activé.
- Service expiré.

Les transitions doivent être contrôlées côté serveur.

17.3. Compatibilité

Le système historique BOOST/PREMIUM doit continuer à fonctionner.

Ne pas le supprimer ni modifier son comportement sans tests de non-régression.

Le nouveau moteur doit permettre une migration progressive des parcours commerciaux.

---

18. SYSTÈME DE PAIEMENT

Réutiliser les intégrations existantes avant d'envisager de nouveaux fournisseurs.

Examiner :

- CinetPay.
- PayDunya.
- Orange Money.
- Wave.
- Moov Money.
- Virement bancaire si applicable.
- Paiement manuel contrôlé si autorisé.

Ne pas déclarer qu'un opérateur est intégré tant que les véritables opérations n'ont pas été testées.

18.1. Sécurité

- Vérification des signatures des notifications.
- Vérification côté serveur.
- Protection contre les doublons.
- Références uniques.
- Idempotence.
- Journalisation.
- Gestion des échecs.
- Gestion des délais.
- Réconciliation.
- Remboursements traçables.

Ne jamais considérer une capture d'écran comme preuve automatique d'un paiement réussi.

Ne jamais activer un service sur une simple réponse du navigateur.

18.2. Politique de désactivation

Vérifier particulièrement le comportement de "payment-policy.js" et son raccordement à "payments.js".

Toute politique de paiement désactivée doit être respectée dans tous les chemins d'exécution.

Il est interdit qu'un service se réactive par une valeur de repli permissive.

---

19. JOURNAL FINANCIER CENTRAL

Créer ou adapter un journal financier fiable.

Il doit enregistrer tous les mouvements liés aux activités économiques.

Types :

- Encaissement.
- Revenu IKA SÔ.
- Commission partenaire.
- Commission agence.
- Somme due à un bénéficiaire.
- Remboursement.
- Retrait.
- Ajustement justifié.
- Frais fournisseur.
- Autres mouvements autorisés.

Chaque écriture doit comporter :

- Identifiant unique.
- Référence.
- Date.
- Origine.
- Type.
- Montant entier dans la plus petite unité de la devise.
- Code devise.
- Bénéficiaire.
- Payeur éventuel.
- Commande associée.
- Transaction associée.
- Statut.
- Auteur.
- Justificatif éventuel.

19.1. Règles obligatoires

Le journal financier doit être append-only dans son fonctionnement métier.

Il est interdit de modifier silencieusement une écriture validée.

Une correction doit être réalisée par une écriture d'annulation ou de régularisation liée à l'écriture originale.

Les commissions dues aux tiers ne doivent pas être comptabilisées comme revenus propres d'IKA SÔ.

---

20. PORTEFEUILLE DE SUIVI DES COMMISSIONS

Créer un portefeuille interne de suivi pour les partenaires et bénéficiaires.

Il ne doit pas être présenté comme un compte bancaire ni comme de la monnaie électronique.

Il doit afficher :

- Solde disponible à réclamer.
- Commissions en attente.
- Commissions validées.
- Commissions bloquées.
- Paiements effectués.
- Historique.

Le solde doit provenir du journal financier.

Ne pas autoriser la modification directe d'un solde par un administrateur.

20.1. Retraits

Prévoir :

- Demande de retrait.
- Montant.
- Moyen de paiement.
- Bénéficiaire.
- Contrôle du solde.
- Vérification du compte.
- Validation.
- Exécution.
- Référence de paiement.
- Preuve.
- Historique.

Les retraits doivent rester désactivés par défaut.

Prévoir des seuils minimum et maximum configurables.

Les paiements de commissions doivent respecter les obligations réglementaires locales.

---

21. MOTEUR DE RÉPARTITION DES REVENUS

Créer un moteur permettant de répartir une commission entre plusieurs bénéficiaires.

Exemple :

Commission totale : 10 000 FCFA.

- IKA SÔ : 60 %.
- Partenaire : 40 %.

Résultat :

- IKA SÔ : 6 000 FCFA.
- Partenaire : 4 000 FCFA.

Le moteur doit prendre en charge :

- Montant fixe.
- Pourcentage.
- Plusieurs bénéficiaires.
- Priorité des règles.
- Plafond.
- Seuil.
- Conditions de déclenchement.
- Arrondi.
- Devise.
- Annulation.
- Remboursement.

Les règles doivent être enregistrées au moment de la transaction afin qu'une modification ultérieure des taux ne change pas rétroactivement les commissions déjà acquises.

La somme des répartitions ne doit pas dépasser le montant disponible à répartir.

Les écarts d'arrondi doivent être gérés de manière déterministe.

---

22. OWNER CENTER — GESTION ÉCONOMIQUE

Intégrer les nouvelles fonctionnalités dans le Owner Center existant.

Créer une rubrique principale :

GESTION ÉCONOMIQUE

Sous-rubriques recommandées :

1. Tableau de bord financier.
2. Configuration de la monétisation.
3. Gestion des douze modules.
4. Catalogue commercial.
5. Tarification.
6. Commandes.
7. Abonnements.
8. Publications payantes.
9. Sponsoring.
10. Paiements.
11. Factures.
12. Remboursements.
13. CRM commercial.
14. Contacts qualifiés.
15. Partenaires.
16. Commissions.
17. Portefeuilles.
18. Retraits.
19. Transactions immobilières.
20. Publicités.
21. Services professionnels.
22. Gestion par pays.
23. Rapports.
24. Journal d'audit.

Ne pas créer un deuxième Owner Center.

Réutiliser le système de navigation, les composants et les styles déjà présents.

---

23. INTERFACE DE CONFIGURATION DES MODULES

Le Superadmin doit voir la liste des douze modules.

Chaque ligne doit contenir :

- Nom du module.
- Description.
- Interrupteur général.
- État.
- Catégories de comptes autorisées.
- Tarifs.
- Pays.
- Date d'activation.
- Historique.

L'interrupteur de chaque catégorie de compte doit permettre une activation individuelle.

Exemple :

Module : Publication payante.

- Compte standard : OFF.
- Compte annonceur : OFF.
- Compte agence : OFF.
- Compte Premium : OFF.
- Propriétaire professionnel : OFF.

L'état par défaut est toujours OFF.

Une activation doit demander une confirmation explicite et expliquer les conséquences commerciales.

Les changements doivent être enregistrés dans le journal d'audit.

---

24. GESTION MULTI-PAYS ET MULTIDEVISE

Préparer le système pour plusieurs pays africains.

Exemples :

- Mali : XOF.
- Côte d'Ivoire : XOF.
- Sénégal : XOF.
- Burkina Faso : XOF.
- Bénin : XOF.
- Guinée : GNF.

Le code devise doit être enregistré sur chaque opération financière.

Ne pas supposer que tous les pays utilisent le même fournisseur de paiement.

Chaque pays doit pouvoir avoir :

- Ses tarifs.
- Ses devises.
- Ses fournisseurs.
- Ses règles commerciales.
- Ses conditions.
- Ses modules autorisés.

Les conversions de devises doivent conserver :

- Devise source.
- Devise cible.
- Taux utilisé.
- Date du taux.
- Montant source.
- Montant converti.

Ne jamais additionner des montants de devises différentes sans conversion documentée.

---

25. NOTIFICATIONS

Prévoir des notifications internes pour :

- Paiement initié.
- Paiement confirmé.
- Paiement refusé.
- Facture créée.
- Abonnement expirant.
- Abonnement expiré.
- Annonce sponsorisée activée.
- Commission attribuée.
- Commission validée.
- Commission bloquée.
- Retrait demandé.
- Retrait payé.
- Transaction déclarée.
- Transaction contestée.
- Demande de visite confirmée.
- Demande de vérification terminée.

Prévoir l'extension vers e-mail et WhatsApp si les intégrations existantes le permettent.

Ne pas envoyer de notification de paiement confirmé avant la confirmation fiable du fournisseur.

---

26. SÉCURITÉ ET PERMISSIONS

Toutes les opérations sensibles doivent être protégées côté serveur.

Examiner et respecter les rôles et permissions existants.

Prévoir des permissions distinctes pour :

- Consulter les revenus.
- Consulter les paiements.
- Modifier les tarifs.
- Activer les modules.
- Gérer les produits.
- Valider les commissions.
- Valider les retraits.
- Gérer les remboursements.
- Consulter les données des partenaires.
- Gérer les campagnes.
- Consulter les rapports.

Le Superadmin conserve le contrôle central.

Les administrateurs délégués ne doivent recevoir que les permissions explicitement accordées.

Les administrateurs locaux ne doivent jamais pouvoir modifier les paramètres globaux de monétisation.

Les opérations financières sensibles doivent demander une confirmation supplémentaire et être journalisées.

Prévoir une protection contre :

- Fraude.
- Double paiement.
- Double commission.
- Fausse transaction.
- Fausse attribution.
- Fausse identité.
- Modification de prix côté client.
- Accès non autorisé.
- Usurpation d'identité.
- Modification frauduleuse des soldes.

---

27. NOUVELLES STRUCTURES DE BASE DE DONNÉES

Examiner d'abord les tables existantes et réutiliser celles qui remplissent déjà le rôle nécessaire.

Structures conceptuelles à prévoir si elles sont réellement absentes :

- "ika_monetization_modules"
- "ika_monetization_account_rules"
- "ika_commercial_products"
- "ika_commercial_orders"
- "ika_order_items"
- "ika_partner_referrals"
- "ika_commission_rules"
- "ika_commissions"
- "ika_financial_entries"
- "ika_partner_payouts"
- "ika_lead_consents"
- "ika_lead_access"
- "ika_transactions"

Ces noms sont des propositions et non une obligation de duplication.

Avant de créer une table :

1. Vérifier si une table équivalente existe.
2. Examiner ses relations.
3. Examiner ses contraintes.
4. Examiner ses index.
5. Examiner les données historiques.
6. Déterminer si une extension additive suffit.

27.1. Migrations

La dernière migration historiquement observée était la migration 095.

Vérifier la dernière migration réelle avant d'en créer une nouvelle.

Respecter strictement la numérotation.

Les migrations doivent être :

- Additives autant que possible.
- Réexécutables sans dommage selon le mécanisme du projet.
- Compatibles avec les données historiques.
- Documentées.
- Testées sur une base de test.

Ne pas supprimer des colonnes ou tables utilisées sans migration de transition et justification.

---

28. PERFORMANCE ET QUALITÉ DU CODE

Le système doit rester adapté aux appareils mobiles et aux connexions Internet parfois limitées.

Éviter :

- Animations coûteuses.
- Requêtes répétitives.
- Chargement inutile de grandes listes.
- Multiplication de services équivalents.
- Duplication des règles commerciales.
- Calculs financiers uniquement dans le navigateur.

Prévoir :

- Pagination.
- Index adaptés.
- Transactions SQL.
- Contraintes d'intégrité.
- Contrôles d'accès.
- Journalisation.
- Gestion des erreurs.
- Réponses API cohérentes.

Conserver le style visuel actuel d'IKA SÔ et vérifier le mode clair et le mode sombre.

Ne pas introduire de refonte graphique générale non nécessaire.

---

29. TESTS OBLIGATOIRES

Chaque module doit avoir des tests métier et techniques.

29.1. Tests de désactivation

Tester impérativement :

- Monétisation générale OFF.
- Module OFF.
- Compte non autorisé.
- Produit OFF.
- Pays non autorisé.
- Configuration tarifaire absente.
- Tentative d'appel API directe.
- Redémarrage du serveur.
- Nouvelle installation.
- Mise à jour de la base.

Résultat attendu : aucune opération payante non autorisée ne doit aboutir.

29.2. Tests de paiement

Tester :

- Paiement réussi.
- Paiement échoué.
- Paiement annulé.
- Notification fournisseur invalide.
- Notification répétée.
- Montant incorrect.
- Devise incorrecte.
- Commande inexistante.
- Double traitement.
- Remboursement.
- Délai de confirmation.

29.3. Tests de commissions

Tester :

- Commission fixe.
- Commission en pourcentage.
- Plusieurs bénéficiaires.
- Annulation.
- Remboursement.
- Litige.
- Double attribution.
- Double paiement.
- Arrondi.
- Devise différente.

29.4. Tests de permissions

Tester chaque rôle.

Un administrateur local ne doit pas pouvoir accéder aux paramètres globaux du Superadmin.

Un partenaire ne doit consulter que ses propres données.

Une agence ne doit pas accéder aux coordonnées des prospects non autorisés.

29.5. Tests d'interface

Vérifier :

- Android.
- Ordinateur.
- Navigation mobile.
- Mode clair.
- Mode sombre.
- Tableaux.
- Formulaires.
- Notifications.
- Messages d'erreur.
- Chargement.

29.6. Non-régression

Relancer l'intégralité des tests existants.

Ne pas supprimer ou affaiblir des tests existants pour obtenir un résultat positif.

Le rapport doit comparer les résultats avant et après.

---

30. STRATÉGIE DE DÉVELOPPEMENT

Respecter les phases suivantes.

PHASE 0 — AUDIT

- Cartographie.
- Dépendances.
- Données.
- Permissions.
- Paiements.
- CRM.
- Owner Center.

Livrable : "AUDIT_SYSTEME_ECONOMIQUE.md"

PHASE 1 — ARCHITECTURE

- Monetization Manager.
- Configuration centrale.
- Règles par compte.
- Règles par pays.
- Catalogue.

Livrable : architecture documentée.

PHASE 2 — COMMANDES ET PAIEMENTS

- Commandes génériques.
- Adaptation des paiements.
- Facturation.
- Remboursements.
- Compatibilité BOOST/PREMIUM.

PHASE 3 — PREMIERS PRODUITS COMMERCIAUX

- Publications.
- Abonnements agences.
- Sponsoring.

PHASE 4 — PARTENAIRES

- Inscription.
- Attribution.
- Prospects.
- Commissions.
- Espace partenaire.

PHASE 5 — FINANCE

- Journal financier.
- Répartitions.
- Portefeuilles.
- Retraits.
- Transactions immobilières.

PHASE 6 — SERVICES COMPLÉMENTAIRES

- Contacts qualifiés.
- Vérifications.
- Visites.
- Publicités.
- Services professionnels.
- Gestion immobilière.

PHASE 7 — RECETTE FINALE

- Sécurité.
- Permissions.
- Tests.
- Non-régression.
- Performance.
- Mobile.
- Desktop.
- Documentation.
- Préparation au lancement.

Chaque phase doit être testée et documentée avant la suivante.

---

31. GESTION GIT ET PROTECTION DU DÉPÔT

Ne jamais développer directement sur "main".

Créer une branche dédiée après vérification de l'état réel du dépôt.

Exemple :

"feature/systeme-economique-ika-so"

Avant les changements :

- Vérifier les modifications non validées.
- Vérifier le dernier commit.
- Préserver les travaux en cours.
- Créer un point de restauration.
- Documenter la branche.

Effectuer des commits cohérents par phase.

Ne pas écraser les travaux d'autres agents.

Ne pas effectuer de déploiement automatique en production sans autorisation explicite du propriétaire.

---

32. DOCUMENTATION OBLIGATOIRE

Maintenir les quatre documents de référence du projet :

1. "CAHIER_DES_CHARGES.md"
2. "SUIVI_EXECUTION.md"
3. "ARCHITECTURE_TECHNIQUE.md"
4. "ETAT_ACTUEL.md"

Ajouter :

5. "AUDIT_SYSTEME_ECONOMIQUE.md"
6. "ARCHITECTURE_MONETISATION.md"
7. "DOCUMENTATION_PAIEMENTS.md"
8. "DOCUMENTATION_COMMISSIONS.md"
9. "GUIDE_OWNER_CENTER_ECONOMIQUE.md"
10. "PLAN_TESTS_ECONOMIQUES.md"

Ne pas créer inutilement des documents redondants.

Mettre à jour les documents existants lorsqu'une information relève déjà de leur responsabilité.

---

33. LIVRABLES FINAUX OBLIGATOIRES

À la fin du chantier, fournir :

1. Le code complet intégré.
2. Les migrations SQL.
3. Les services backend.
4. Les routes API.
5. Les interfaces Owner Center.
6. L'espace partenaire.
7. Le catalogue commercial.
8. Le système de commandes.
9. Le système financier.
10. Le moteur de commissions.
11. Le système de notifications.
12. Les tests automatisés.
13. Le rapport de sécurité.
14. Le rapport de non-régression.
15. Les quatre documents de référence mis à jour.
16. La documentation des nouveaux modules.
17. Le rapport de déploiement, si celui-ci est autorisé.

Le système doit être livré fonctionnel, et non sous forme de simples maquettes.

---

34. CRITÈRES D'ACCEPTATION FINALE

La mission ne peut être déclarée terminée que si les conditions suivantes sont remplies.

Architecture

- [ ] Les douze modules sont intégrés.
- [ ] Les services existants ont été réutilisés lorsque possible.
- [ ] Aucune duplication inutile n'a été créée.
- [ ] Le Monetization Manager est centralisé.
- [ ] Le catalogue commercial est configurable.

Désactivation

- [ ] Monétisation générale OFF.
- [ ] Douze modules OFF.
- [ ] Produits payants OFF.
- [ ] Règles par compte OFF.
- [ ] Retraits OFF.
- [ ] Commissions OFF.
- [ ] Les anciennes fonctionnalités gratuites restent opérationnelles.

Paiements

- [ ] Les paiements sont confirmés côté serveur.
- [ ] Les doublons sont bloqués.
- [ ] Les remboursements sont traçables.
- [ ] BOOST et PREMIUM restent compatibles.
- [ ] Les fournisseurs sont réellement testés avant toute déclaration de disponibilité.

Partenaires

- [ ] Inscription.
- [ ] Attribution.
- [ ] Historique.
- [ ] Commissions.
- [ ] Portefeuille.
- [ ] Retraits.
- [ ] Protection contre les fraudes.

Finance

- [ ] Journal financier.
- [ ] Historique immuable des écritures validées.
- [ ] Répartition des revenus.
- [ ] Séparation des revenus propres et des sommes dues aux tiers.
- [ ] Gestion des devises.

Interface

- [ ] Owner Center intégré.
- [ ] Permissions contrôlées.
- [ ] Mobile testé.
- [ ] Desktop testé.
- [ ] Mode clair testé.
- [ ] Mode sombre testé.

Qualité

- [ ] Tests existants réussis.
- [ ] Nouveaux tests réussis.
- [ ] Aucun bug critique ouvert.
- [ ] Aucune régression critique.
- [ ] Documentation à jour.

---

35. FORMAT DES COMPTES RENDUS DE L'AGENT

À chaque livraison, fournir un compte rendu concis :

1. Travaux terminés

- Fonctionnalités réellement réalisées.

2. Travaux effectués pendant cette tâche

- Fichiers modifiés.
- Tables ajoutées ou modifiées.
- Routes créées.
- Services adaptés.

3. Tests

- Tests exécutés.
- Résultats.
- Échecs éventuels.

4. État des douze modules

- Terminé.
- En cours.
- Non commencé.
- Bloqué.

5. Risques et problèmes

- Problèmes rencontrés.
- Décisions techniques.
- Solutions retenues.

6. Progression

- Pourcentage réel.
- Prochaine étape.

Ne jamais annoncer qu'une fonctionnalité est terminée si elle n'a pas été testée.

Ne jamais présenter un paiement simulé comme un paiement réel.

Ne jamais présenter une migration écrite comme une migration effectivement exécutée.

---

36. DIRECTIVE FINALE À L'AGENT

Tu dois réaliser un système économique complet, cohérent et professionnel pour IKA SÔ Manager PRO.

Tu ne dois pas reconstruire l'application.

Tu dois adapter intelligemment l'existant, préserver les fonctionnalités historiques et ajouter les douze sources de revenus dans une architecture centralisée.

Le système doit être conçu dès le départ pour évoluer vers plusieurs pays africains.

La sécurité financière, la traçabilité, les permissions et la désactivation par défaut sont des exigences non négociables.

RÈGLE ABSOLUE DE LANCEMENT :

AUCUNE DES DOUZE SOURCES DE REVENUS NE DOIT ÊTRE ACTIVÉE AUTOMATIQUEMENT.

Le Superadmin doit disposer de tous les outils nécessaires pour décider quand, où, pour quels comptes et à quels tarifs chaque module sera lancé.

OBJECTIF FINAL :

Faire d'IKA SÔ Manager PRO une véritable plateforme immobilière africaine disposant d'un système commercial et financier professionnel, capable de générer des revenus récurrents, de rémunérer ses partenaires et de soutenir le développement de son réseau immobilier.

La livraison doit être complète, testée, documentée, sécurisée et compatible avec l'application existante.

FIN DU CAHIER D'ORDONNANCE.
