-- Retour arrière 145 : seules les données de présence sont perdues.
begin;
drop table if exists ika_presence;
delete from _migrations where name = '145_presence_messagerie.sql';
commit;
