-- Retour arrière de 122_newsletter_consent_history.sql.
-- ATTENTION : supprime l'historique des consentements, y compris les événements enregistrés après migration.
begin;
drop table if exists ika_newsletter_consent_events;
delete from _migrations where name = '122_newsletter_consent_history.sql';
commit;
