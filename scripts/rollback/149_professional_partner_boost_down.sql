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
  if exists (
    select 1 from ika_commercial_products
     where code = 'PARTNER_BOOST_7D'
       and (name <> 'Mise en avant du profil professionnel — 7 jours'
         or description <> 'Visibilité dans la colonne Partenaires boostés et dans le fil mobile. Réservée aux professionnels actifs et certifiés.'
         or module_code <> 'SPONSORED'
         or categories <> array['ADVERTISER', 'AGENCY', 'PRO_OWNER']::text[]
         or country_code <> 'ML' or currency <> 'XOF'
         or pricing_mode <> 'PER_PERIOD' or amount <> 0 or duration_days <> 7
         or active is true or terms_version <> 1)
  ) then
    raise exception 'Rollback 149 refusé : la formule partenaire a été configurée ou activée ; conservez son historique commercial.';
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
