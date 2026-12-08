-- Appliquée sur le projet Supabase « Apps » (mzqleykmqbotbmwbgfpb) le 2026-12-08.
-- Leads du site : schéma privé, aucune lecture par clé publique, écriture par RPC
-- réservée à service_role, purge loi 09-08 après 3 ans sans contact.

create schema if not exists blackwire;
revoke all on schema blackwire from public, anon, authenticated;

create table blackwire.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  last_contact_at timestamptz not null default now(),
  source text not null check (source in ('radar', 'contact')),
  name text not null check (char_length(name) between 2 and 80),
  email text not null check (char_length(email) between 5 and 120),
  phone text check (phone ~ '^\+?\d{8,15}$'),
  role text check (char_length(role) <= 80),
  rdv_mode text check (rdv_mode in ('visio', 'presentiel', 'indifferent')),
  sector_id text check (char_length(sector_id) <= 40),
  size_id text check (char_length(size_id) <= 40),
  subject text check (char_length(subject) <= 150),
  message text check (char_length(message) <= 5000),
  answers jsonb,
  global_score numeric(5,1) check (global_score between 0 and 100),
  global_level smallint check (global_level between 1 and 5),
  axis_scores jsonb,
  roadmap jsonb,
  framework_version text,
  consent boolean not null default false,
  email_delivered boolean,
  odoo_lead_id integer,
  odoo_error text,
  status text not null default 'nouveau' check (status in ('nouveau', 'rappele', 'rdv', 'client', 'perdu'))
);
comment on table blackwire.leads is 'Leads du site blackwire.ma (Radar Digital et formulaire de contact). Loi 09-08 : conservation 3 ans après le dernier contact, purge quotidienne.';

create index leads_created_at_idx on blackwire.leads (created_at desc);
create index leads_email_idx on blackwire.leads (email);

alter table blackwire.leads enable row level security;
revoke all on blackwire.leads from public, anon, authenticated;

create or replace function public.blackwire_record_lead(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into blackwire.leads (
    source, name, email, phone, role, rdv_mode, sector_id, size_id, subject, message,
    answers, global_score, global_level, axis_scores, roadmap, framework_version, consent
  ) values (
    p->>'source', p->>'name', lower(p->>'email'), nullif(p->>'phone', ''), p->>'role', p->>'rdv_mode',
    p->>'sector_id', p->>'size_id', p->>'subject', p->>'message',
    p->'answers', (p->>'global_score')::numeric, (p->>'global_level')::smallint,
    p->'axis_scores', p->'roadmap', p->>'framework_version', coalesce((p->>'consent')::boolean, false)
  )
  returning id into new_id;
  return new_id;
end;
$$;

create or replace function public.blackwire_update_lead_sync(p_id uuid, p_email_delivered boolean, p_odoo_lead_id integer, p_odoo_error text)
returns void
language sql
security definer
set search_path = ''
as $$
  update blackwire.leads
     set email_delivered = p_email_delivered,
         odoo_lead_id = p_odoo_lead_id,
         odoo_error = left(p_odoo_error, 500)
   where id = p_id;
$$;

revoke all on function public.blackwire_record_lead(jsonb) from public, anon, authenticated;
revoke all on function public.blackwire_update_lead_sync(uuid, boolean, integer, text) from public, anon, authenticated;
grant execute on function public.blackwire_record_lead(jsonb) to service_role;
grant execute on function public.blackwire_update_lead_sync(uuid, boolean, integer, text) to service_role;

create or replace function blackwire.purge_expired_leads()
returns integer
language sql
security definer
set search_path = ''
as $$
  with d as (delete from blackwire.leads where last_contact_at < now() - interval '3 years' returning 1)
  select count(*)::integer from d;
$$;
revoke all on function blackwire.purge_expired_leads() from public, anon, authenticated;

select cron.schedule('blackwire-purge-leads', '17 3 * * *', 'select blackwire.purge_expired_leads()');
