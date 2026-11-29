-- Système économique, Phase 4 : contestations des apporteurs d'affaires (cahier d'ordonnance du 28/11/2026, §14.5), reportées de la PR #37
-- sur le socle de la migration 104 (décision du propriétaire du 29/11/2026). Migration ADDITIVE et relançable : une table nouvelle.
-- Une contestation vise SOIT une revendication refusée (ligne d'historique), SOIT une commission bloquée ou annulée.
-- Retour arrière : scripts/rollback/105_apporteurs_contestations_down.sql

create table if not exists ika_referral_disputes (
  id text primary key,
  partner_id text not null references ika_referral_partners (id) on delete cascade,
  claim_event_id text references ika_referral_events (id) on delete cascade,
  commission_id text references ika_referral_commissions (id) on delete cascade,
  reason text not null check (char_length(reason) between 10 and 2000),
  status text not null default 'OPEN' check (status in ('OPEN', 'ACCEPTED', 'REJECTED')),
  decided_by text references ika_users (id) on delete set null,
  decided_at timestamptz,
  decision_note text not null default '' check (char_length(decision_note) <= 500),
  created_at timestamptz not null default now(),
  check ((claim_event_id is null) <> (commission_id is null))
);
create unique index if not exists ika_referral_disputes_open_idx on ika_referral_disputes (coalesce(claim_event_id, commission_id)) where status = 'OPEN';
create index if not exists ika_referral_disputes_partner_idx on ika_referral_disputes (partner_id, created_at);
