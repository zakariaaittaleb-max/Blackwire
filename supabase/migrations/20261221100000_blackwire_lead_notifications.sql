-- Alertes à chaque nouveau lead (radar ou contact), réglées depuis /admin.
--   - Push sur téléphone via ntfy (l'application ntfy s'abonne à une « rubrique » secrète) ;
--   - e-mail d'alerte court vers une adresse au choix, en plus du e-mail complet envoyé à l'équipe.
-- Un seul réglage pour tout le site (ligne unique). Seule l'Edge Function blackwire-lead (service_role)
-- lit les réglages hors session ; l'admin les lit et les modifie avec son jeton de session.

create table if not exists blackwire.notification_settings (
  id boolean primary key default true check (id),
  push_enabled boolean not null default false,
  push_topic text not null default '' check (push_topic = '' or push_topic ~ '^[A-Za-z0-9_-]{8,64}$'),
  email_enabled boolean not null default false,
  email_to text not null default '' check (char_length(email_to) <= 120),
  updated_at timestamptz not null default now(),
  updated_by text not null default 'initialisation'
);
-- Départ : e-mail d'alerte activé vers l'adresse du propriétaire du site ; le push s'active dans /admin
-- une fois l'application ntfy installée (il faut choisir la rubrique à laquelle le téléphone s'abonne).
insert into blackwire.notification_settings (id, email_enabled, email_to)
values (true, true, 'zakaria.aittaleb@gmail.com')
on conflict (id) do nothing;

alter table blackwire.notification_settings enable row level security;
revoke all on blackwire.notification_settings from public, anon, authenticated;

-- Lecture et modification par l'admin, avec son jeton de session.
create or replace function public.blackwire_admin_notifications(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if blackwire.admin_session_user(p_token) is null then
    raise exception 'non autorisé' using errcode = '28000';
  end if;
  return (select to_jsonb(s) - 'id' from blackwire.notification_settings s where s.id);
end;
$$;

create or replace function public.blackwire_admin_set_notifications(p_token text, p_settings jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u text := blackwire.admin_session_user(p_token);
  push_on boolean := coalesce((p_settings->>'push_enabled')::boolean, false);
  topic text := trim(coalesce(p_settings->>'push_topic', ''));
  mail_on boolean := coalesce((p_settings->>'email_enabled')::boolean, false);
  mail_to text := lower(trim(coalesce(p_settings->>'email_to', '')));
begin
  if u is null then
    raise exception 'non autorisé' using errcode = '28000';
  end if;
  if push_on and topic = '' then
    raise exception 'rubrique manquante' using errcode = '22023';
  end if;
  if mail_on and mail_to !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then
    raise exception 'adresse invalide' using errcode = '22023';
  end if;
  update blackwire.notification_settings
  set push_enabled = push_on, push_topic = topic, email_enabled = mail_on, email_to = mail_to,
      updated_at = now(), updated_by = u
  where id;
  return (select to_jsonb(s) - 'id' from blackwire.notification_settings s where s.id);
end;
$$;

-- Réglages actifs pour l'envoi : réservé à l'Edge Function.
create or replace function public.blackwire_notification_settings()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select to_jsonb(s) - 'id' from blackwire.notification_settings s where s.id;
$$;

revoke all on function public.blackwire_admin_notifications(text) from public;
revoke all on function public.blackwire_admin_set_notifications(text, jsonb) from public;
revoke all on function public.blackwire_notification_settings() from public, anon, authenticated;
grant execute on function public.blackwire_admin_notifications(text) to anon, authenticated, service_role;
grant execute on function public.blackwire_admin_set_notifications(text, jsonb) to anon, authenticated, service_role;
grant execute on function public.blackwire_notification_settings() to service_role;
