-- Retour arrière de 108_security_p0_lock_financial_permissions.sql.
-- Réactive les délégations telles qu'elles existaient avant cette migration.
update ika_permissions
   set delegable = true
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
insert into ika_role_permissions (role, permission_code)
select 'ADMIN', 'payments.manage'
where exists (select 1 from ika_permissions where code = 'payments.manage')
on conflict do nothing;
