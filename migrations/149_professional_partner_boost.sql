-- TASK sponsoring : offre commerciale distincte pour la mise en avant d'un profil professionnel certifié.
-- Le produit est volontairement inactif et à 0 XOF : le Superadmin doit fixer le tarif positif avant activation.
-- Retour arrière : scripts/rollback/149_professional_partner_boost_down.sql

alter table ika_advertiser_profiles
  add column if not exists partner_boost_until timestamptz;

create index if not exists ika_advertiser_profiles_partner_boost_idx
  on ika_advertiser_profiles (partner_boost_until)
  where partner_boost_until is not null;

insert into ika_commercial_products
  (id, code, name, description, module_code, categories, country_code, currency,
   pricing_mode, amount, duration_days, conditions, terms_version, active)
values
  ('task-sponsor-partner-boost-7d', 'PARTNER_BOOST_7D',
   'Mise en avant du profil professionnel — 7 jours',
   'Visibilité dans la colonne Partenaires boostés et dans le fil mobile. Réservée aux professionnels actifs et certifiés.',
   'SPONSORED', array['ADVERTISER', 'AGENCY', 'PRO_OWNER'], 'ML', 'XOF',
   'PER_PERIOD', 0, 7,
   'Tarif à fixer par le Superadmin avant activation. Diffusion après paiement confirmé. Réservé aux comptes professionnels actifs et certifiés. Les durées achetées se cumulent.',
   1, false)
on conflict (code) do nothing;

comment on column ika_advertiser_profiles.partner_boost_until is
  'Fin de la mise en avant professionnelle payante ; distincte de la mise à la une des annonces.';
