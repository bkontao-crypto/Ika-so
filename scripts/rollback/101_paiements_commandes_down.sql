-- Retour arrière de 101_paiements_commandes.sql. À lancer AVANT le retour arrière de 100.
-- Refuse de s'exécuter s'il existe déjà des paiements de commande : les supprimer ferait perdre des écritures d'argent (décision du propriétaire requise).
begin;
do $$
begin
  if exists (select 1 from ika_payments where kind = 'ORDER' or offer_code is null or days is null) then
    raise exception 'Retour arrière 101 refusé : des paiements de commande existent. Les sauvegarder et obtenir la décision du propriétaire.';
  end if;
end $$;

drop index if exists ika_payments_order_pending_idx;
alter table ika_payments drop constraint if exists ika_payments_kind_check;
alter table ika_payments add constraint ika_payments_kind_check check (kind in ('BOOST', 'PREMIUM'));
alter table ika_payments alter column days set not null;
alter table ika_payments alter column offer_code set not null;
delete from _migrations where name = '101_paiements_commandes.sql';
commit;
