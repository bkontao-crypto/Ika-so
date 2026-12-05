-- TASK-031 : types audio autorisés et rattachement privé des fichiers aux messages.
-- Aucun contenu existant n'est déplacé, supprimé ou rendu public.
alter table stored_files drop constraint if exists stored_files_mime_type_check;
alter table stored_files add constraint stored_files_mime_type_check
  check (mime_type in ('image/png','image/jpeg','image/webp','application/pdf','audio/mpeg','audio/ogg','audio/webm','audio/mp4'));

create table if not exists ika_message_attachments (
  id text primary key,
  thread_id text not null references ika_threads(id) on delete cascade,
  message_id text not null unique references ika_messages(id) on delete cascade,
  sender_id text not null references ika_users(id) on delete cascade,
  file_id uuid not null unique references stored_files(id) on delete restrict,
  file_name text not null check (length(file_name) between 1 and 120),
  mime_type text not null check (mime_type in ('image/png','image/jpeg','image/webp','application/pdf','audio/mpeg','audio/ogg','audio/webm','audio/mp4')),
  file_size integer not null check (file_size between 1 and 2097152),
  status text not null default 'ACTIVE' check (status in ('ACTIVE','REPORTED','REMOVED')),
  reported_by text references ika_users(id) on delete set null,
  report_reason text,
  reported_at timestamptz,
  removed_by text references ika_users(id) on delete set null,
  removed_reason text,
  removed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists ika_message_attachments_thread_idx
  on ika_message_attachments(thread_id, created_at desc);
create index if not exists ika_message_attachments_sender_day_idx
  on ika_message_attachments(sender_id, created_at desc);
