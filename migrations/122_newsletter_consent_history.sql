-- Historique append-only des consentements newsletter.
-- Les anciennes inscriptions sont reprises avec leur date existante, sans inventer de preuve supplémentaire.
create table if not exists ika_newsletter_consent_events (
  id bigserial primary key,
  user_id text not null references ika_users(id) on delete cascade,
  event text not null check (event in ('SUBSCRIBED', 'UNSUBSCRIBED')),
  occurred_at timestamptz not null default now(),
  source text not null default 'account_settings',
  policy_version text
);
create index if not exists ika_newsletter_consent_events_user_time_idx
  on ika_newsletter_consent_events (user_id, occurred_at desc, id desc);

insert into ika_newsletter_consent_events (user_id, event, occurred_at, source, policy_version)
select o.user_id, 'SUBSCRIBED', o.opted_in_at, 'migration_backfill', 'legacy_unknown'
  from ika_newsletter_optin o
 where not exists (
   select 1 from ika_newsletter_consent_events e
    where e.user_id = o.user_id and e.event = 'SUBSCRIBED'
      and e.occurred_at = o.opted_in_at and e.source = 'migration_backfill'
 );
