-- TASK P0 sécurité : les opérations financières et décisions Premium ne sont jamais délégables.
-- Migration additive : aucune donnée, paiement, compte ou historique n'est supprimé.
-- Les droits applicatifs sont alignés dans server/lib/permissions.js.
update ika_permissions
   set delegable = false
 where code in (
   'premium.decide',
   'payments.manage',
   'offres.tarifs',
   'economie.modules',
   'economie.revenus',
   'economie.paiements',
   'economie.tarifs',
   'economie.produits',
   'economie.commissions',
   'economie.retraits',
   'economie.remboursements',
   'economie.partenaires',
   'economie.campagnes',
   'economie.rapports'
 );
delete from ika_role_permissions
 where role = 'ADMIN' and permission_code = 'payments.manage';
