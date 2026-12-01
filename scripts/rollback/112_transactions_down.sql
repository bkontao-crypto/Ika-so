-- Retour arrière de 112_transactions.sql.
-- Refus de supprimer des dossiers ou pièces métier : exporter/traiter les données avant tout retour arrière.
begin;
do $$
begin
  if exists (select 1 from ika_transactions) then
    raise exception 'Rollback 112 refusé : des dossiers de transactions existent.';
  end if;
  if exists (select 1 from ika_transaction_proofs) then
    raise exception 'Rollback 112 refusé : des justificatifs de transactions existent.';
  end if;
  if exists (select 1 from ika_transaction_history) then
    raise exception 'Rollback 112 refusé : un historique de transactions existe.';
  end if;
end;
$$;
drop table if exists ika_transaction_proofs;
drop table if exists ika_transaction_history;
drop table if exists ika_transactions;
delete from _migrations where name = '112_transactions.sql';
commit;
