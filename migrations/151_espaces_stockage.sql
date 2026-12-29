-- Crée les espaces de stockage Supabase attendus par le serveur (tous PRIVÉS : les fichiers passent par le serveur).
-- Additive et rejouable. Sans effet hors Supabase (pas de schéma « storage » en local).
-- Retour arrière : scripts/rollback/151_espaces_stockage_down.sql
do $$
begin
  if to_regclass('storage.buckets') is not null then
    execute $sql$
      insert into storage.buckets (id, name, public)
      values ('public-media', 'public-media', false), ('private-documents', 'private-documents', false),
             ('message-attachments', 'message-attachments', false), ('campaign-media', 'campaign-media', false)
      on conflict (id) do nothing
    $sql$;
  end if;
end $$;
