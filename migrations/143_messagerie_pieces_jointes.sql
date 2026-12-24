-- Pièces jointes de la messagerie (une par message). Fichiers privés dans stored_files.
-- Retour arrière : scripts/rollback/143_messagerie_pieces_jointes_down.sql
create table if not exists ika_message_attachments (
  message_id text primary key references ika_messages(id) on delete cascade,
  file_id uuid not null references stored_files(id) on delete cascade,
  file_name text not null
);
create index if not exists ika_message_attachments_file_idx on ika_message_attachments (file_id);
-- Aucun accès direct par les rôles publics ; le serveur, propriétaire de la table, n'est pas concerné.
alter table ika_message_attachments enable row level security;
