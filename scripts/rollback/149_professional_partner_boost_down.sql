-- Retour arrière 149 : refuse si l'offre a été achetée, personnalisée ou si une mise en avant est active.
begin;

do $$
begin
  if exists (select 1 from ika_advertiser_profiles where partner_boost_until is not null) then
    raise exception 'Rollback 149 refusé : des profils disposent encore d''une mise en avant professionnelle.';
  end if;
  if exists (select 1 from ika_order_items where product_code like 'PARTNER_BOOST_%') then
    raise exception 'Rollback 149 refusé : des commandes de mise en avant professionnelle doivent conserver leur historique.';
  end if;
  if exists (select 1 from ika_commercial_products where code like 'PARTNER_BOOST_%' and code <> 'PARTNER_BOOST_7D') then
    raise exception 'Rollback 149 refusé : des formules supplémentaires de mise en avant ont été créées.';
  end if;
end $$;

delete from ika_commercial_products where code = 'PARTNER_BOOST_7D';
drop index if exists ika_advertiser_profiles_partner_boost_idx;
alter table ika_advertiser_profiles drop column if exists partner_boost_until;

delete from _migrations where name = '149_professional_partner_boost.sql';
commit;
