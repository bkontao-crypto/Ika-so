-- Retour arrière de 134_chat_attachments.sql.
-- Refus si des pièces jointes existent : aucune preuve ni fichier utilisateur ne doit être supprimé.
begin;
do $$
begin
  if exists (select 1 from ika_message_attachments)
     or exists (select 1 from stored_files where mime_type like 'audio/%') then
    raise exception 'Retour arrière refusé : des pièces jointes ou fichiers audio existent.';
  end if;
end $$;
drop table if exists ika_message_attachments;
alter table stored_files drop constraint if exists stored_files_mime_type_check;
alter table stored_files add constraint stored_files_mime_type_check
  check (mime_type in ('image/png','image/jpeg','image/webp','application/pdf'));
delete from _migrations where name = '134_chat_attachments.sql';
commit;
