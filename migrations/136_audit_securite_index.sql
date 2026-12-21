-- Audit du 13/12/2026 (A-13, A-14, A-24). Migration additive : aucune donnée existante n'est modifiée.

-- A-13 : échecs de connexion conservés en base (survivent au redémarrage, partagés entre instances). Aucune donnée en clair : hachages.
create table if not exists ika_login_failures (
  id bigserial primary key,
  key_hash text not null,
  ip_hash text not null,
  pardoned boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists ika_login_failures_key_idx on ika_login_failures (key_hash, created_at);
create index if not exists ika_login_failures_date_idx on ika_login_failures (created_at);

-- A-14 : statut d'un contact CRM limité à la liste connue. Contrôle à l'écriture d'un NOUVEAU statut seulement :
-- une ancienne ligne au statut inattendu reste modifiable.
create or replace function ika_crm_lead_status_check() returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT' or new.status is distinct from old.status)
     and new.status not in ('NEW', 'CONTACTED', 'VISIT', 'NEGOTIATION', 'WON', 'LOST') then
    raise exception 'statut de contact inconnu : %', new.status using errcode = 'check_violation';
  end if;
  return new;
end $$;
drop trigger if exists ika_crm_lead_status_check on ika_crm_leads;
create trigger ika_crm_lead_status_check before insert or update of status on ika_crm_leads
  for each row execute function ika_crm_lead_status_check();

-- A-24 : index des clés étrangères des tables qui grossissent avec l'usage.
create index if not exists ika_alert_pending_listing_id_fk_idx on ika_alert_pending (listing_id);
create index if not exists ika_comments_user_id_fk_idx on ika_comments (user_id);
create index if not exists ika_commercial_orders_payment_id_fk_idx on ika_commercial_orders (payment_id);
create index if not exists ika_contact_events_user_id_fk_idx on ika_contact_events (user_id);
create index if not exists ika_favorites_listing_id_fk_idx on ika_favorites (listing_id);
create index if not exists ika_financial_entries_reverses_id_fk_idx on ika_financial_entries (reverses_id);
create index if not exists ika_invoices_order_id_fk_idx on ika_invoices (order_id);
create index if not exists ika_invoices_user_id_fk_idx on ika_invoices (user_id);
create index if not exists ika_login_tickets_user_id_fk_idx on ika_login_tickets (user_id);
create index if not exists ika_messages_sender_id_fk_idx on ika_messages (sender_id);
create index if not exists ika_newsletter_deliveries_user_id_fk_idx on ika_newsletter_deliveries (user_id);
create index if not exists ika_order_events_actor_id_fk_idx on ika_order_events (actor_id);
create index if not exists ika_order_items_product_id_fk_idx on ika_order_items (product_id);
create index if not exists ika_payments_listing_id_fk_idx on ika_payments (listing_id);
create index if not exists ika_profile_contact_events_user_id_fk_idx on ika_profile_contact_events (user_id);
create index if not exists ika_proofs_listing_id_fk_idx on ika_proofs (listing_id);
create index if not exists ika_publication_favorites_publication_id_fk_idx on ika_publication_favorites (publication_id);
create index if not exists ika_referral_commissions_attribution_id_fk_idx on ika_referral_commissions (attribution_id);
create index if not exists ika_reports_listing_id_fk_idx on ika_reports (listing_id);
create index if not exists ika_reports_reporter_id_fk_idx on ika_reports (reporter_id);
create index if not exists ika_services_user_id_fk_idx on ika_services (user_id);
create index if not exists ika_team_members_user_id_fk_idx on ika_team_members (user_id);
create index if not exists ika_visit_requests_listing_id_fk_idx on ika_visit_requests (listing_id);
create index if not exists ika_whatsapp_messages_sent_by_fk_idx on ika_whatsapp_messages (sent_by);
