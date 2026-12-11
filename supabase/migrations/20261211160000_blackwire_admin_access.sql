-- Accès administrateur en lecture seule aux leads (page /admin du site).
-- Le site n'a que la clé publique : chaque fonction vérifie un jeton de session.
--   - Mots de passe hachés en bcrypt (pgcrypto), jamais stockés en clair.
--   - Jetons de session aléatoires (32 octets), seule leur empreinte SHA-256 est stockée ; durée 12 h.
--   - 5 échecs de connexion en 15 minutes bloquent l'identifiant pendant 15 minutes.
--   - Aucune fonction ne modifie les leads.
-- Le compte administrateur est créé hors migration, pour que le mot de passe n'apparaisse
-- ni dans le dépôt ni dans l'historique des migrations.

create table if not exists blackwire.admin_users (
  username text primary key check (username = lower(username) and char_length(username) between 2 and 40),
  password_hash text not null,
  updated_at timestamptz not null default now()
);

create table if not exists blackwire.admin_sessions (
  token_hash text primary key,
  username text not null references blackwire.admin_users (username) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create table if not exists blackwire.admin_login_attempts (
  username text not null,
  at timestamptz not null default now(),
  ok boolean not null
);
create index if not exists admin_login_attempts_idx on blackwire.admin_login_attempts (username, at desc);

alter table blackwire.admin_users enable row level security;
alter table blackwire.admin_sessions enable row level security;
alter table blackwire.admin_login_attempts enable row level security;
revoke all on blackwire.admin_users, blackwire.admin_sessions, blackwire.admin_login_attempts from public, anon, authenticated;

-- Utilisateur associé à un jeton valide, ou null.
create or replace function blackwire.admin_session_user(p_token text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select s.username
  from blackwire.admin_sessions s
  where s.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex')
    and s.expires_at > now();
$$;
revoke all on function blackwire.admin_session_user(text) from public, anon, authenticated;

-- Connexion : renvoie un jeton de session, ou null si l'identifiant est refusé ou bloqué.
create or replace function public.blackwire_admin_login(p_user text, p_password text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u text := lower(trim(coalesce(p_user, '')));
  stored text;
  token text;
begin
  delete from blackwire.admin_sessions where expires_at < now();
  delete from blackwire.admin_login_attempts where at < now() - interval '30 days';

  if (select count(*) from blackwire.admin_login_attempts a
      where a.username = u and not a.ok and a.at > now() - interval '15 minutes') >= 5 then
    return null;
  end if;

  select password_hash into stored from blackwire.admin_users where username = u;
  if stored is null or extensions.crypt(coalesce(p_password, ''), stored) <> stored then
    insert into blackwire.admin_login_attempts (username, ok) values (left(u, 40), false);
    return null;
  end if;

  insert into blackwire.admin_login_attempts (username, ok) values (u, true);
  token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into blackwire.admin_sessions (token_hash, username, expires_at)
  values (encode(extensions.digest(token, 'sha256'), 'hex'), u, now() + interval '12 hours');
  return token;
end;
$$;

create or replace function public.blackwire_admin_logout(p_token text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  delete from blackwire.admin_sessions
  where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

-- Lecture de tous les leads (radar et contact), du plus récent au plus ancien.
create or replace function public.blackwire_admin_leads(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  u text := blackwire.admin_session_user(p_token);
begin
  if u is null then
    raise exception 'non autorisé' using errcode = '28000';
  end if;
  return jsonb_build_object(
    'user', u,
    'leads', coalesce((
      select jsonb_agg(to_jsonb(l) order by l.created_at desc)
      from blackwire.leads l
    ), '[]'::jsonb)
  );
end;
$$;

-- Changement de mot de passe (8 caractères minimum). Ferme les autres sessions.
create or replace function public.blackwire_admin_change_password(p_token text, p_old text, p_new text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u text := blackwire.admin_session_user(p_token);
  stored text;
begin
  if u is null then
    raise exception 'non autorisé' using errcode = '28000';
  end if;
  if char_length(coalesce(p_new, '')) < 8 or char_length(p_new) > 128 then
    return false;
  end if;
  select password_hash into stored from blackwire.admin_users where username = u;
  if extensions.crypt(coalesce(p_old, ''), stored) <> stored then
    return false;
  end if;
  update blackwire.admin_users
  set password_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 10)), updated_at = now()
  where username = u;
  delete from blackwire.admin_sessions
  where username = u and token_hash <> encode(extensions.digest(p_token, 'sha256'), 'hex');
  return true;
end;
$$;

revoke all on function public.blackwire_admin_login(text, text) from public;
revoke all on function public.blackwire_admin_logout(text) from public;
revoke all on function public.blackwire_admin_leads(text) from public;
revoke all on function public.blackwire_admin_change_password(text, text, text) from public;
grant execute on function public.blackwire_admin_login(text, text) to anon, authenticated, service_role;
grant execute on function public.blackwire_admin_logout(text) to anon, authenticated, service_role;
grant execute on function public.blackwire_admin_leads(text) to anon, authenticated, service_role;
grant execute on function public.blackwire_admin_change_password(text, text, text) to anon, authenticated, service_role;
