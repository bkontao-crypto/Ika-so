-- Retour arrière 143 : les liens avec les messages sont perdus ; les fichiers restent dans stored_files (nettoyage manuel).
begin;
drop table if exists ika_message_attachments;
delete from _migrations where name = '143_messagerie_pieces_jointes.sql';
commit;
