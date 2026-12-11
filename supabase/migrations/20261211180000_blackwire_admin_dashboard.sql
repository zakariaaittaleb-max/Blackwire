-- Tableau de bord admin : exclusions des statistiques et repères sectoriels « recherche ».
-- Ces deux tables sont propres à l'admin : aucune fonction ne modifie blackwire.leads.

-- Leads retirés des statistiques (tests, doublons…). Ils restent dans la base et dans la grille.
create table if not exists blackwire.admin_exclusions (
  lead_id uuid primary key references blackwire.leads (id) on delete cascade,
  excluded_at timestamptz not null default now(),
  excluded_by text not null
);

-- Repère « recherche » d'un secteur : score attendu (0-100) d'une PME type sur chaque axe.
create table if not exists blackwire.admin_sector_reference (
  sector_id text primary key check (char_length(sector_id) <= 40),
  digitalisation numeric(4,1) not null check (digitalisation between 0 and 100),
  infrastructure numeric(4,1) not null check (infrastructure between 0 and 100),
  data numeric(4,1) not null check (data between 0 and 100),
  ia numeric(4,1) not null check (ia between 0 and 100),
  competences numeric(4,1) not null check (competences between 0 and 100),
  source text not null default '' check (char_length(source) <= 1000),
  updated_at timestamptz not null default now(),
  updated_by text not null default 'initialisation'
);

alter table blackwire.admin_exclusions enable row level security;
alter table blackwire.admin_sector_reference enable row level security;
revoke all on blackwire.admin_exclusions, blackwire.admin_sector_reference from public, anon, authenticated;

-- Valeurs de départ : hypothèses Blackwire, à remplacer par des repères sourcés depuis l'admin.
insert into blackwire.admin_sector_reference (sector_id, digitalisation, infrastructure, data, ia, competences, source) values
  ('sante',     35, 35, 30, 15, 30, 'Hypothèse Blackwire v2, à confirmer par une étude sectorielle.'),
  ('liberal',   45, 35, 35, 25, 35, 'Hypothèse Blackwire v2, à confirmer par une étude sectorielle.'),
  ('industrie', 35, 40, 35, 15, 30, 'Hypothèse Blackwire v2, à confirmer par une étude sectorielle.'),
  ('retail',    45, 35, 35, 20, 30, 'Hypothèse Blackwire v2, à confirmer par une étude sectorielle.'),
  ('services',  40, 30, 30, 15, 35, 'Hypothèse Blackwire v2, à confirmer par une étude sectorielle.'),
  ('autre',     40, 35, 32, 18, 32, 'Hypothèse Blackwire v2, à confirmer par une étude sectorielle.')
on conflict (sector_id) do nothing;

-- Tout ce dont le tableau de bord a besoin, en un appel.
create or replace function public.blackwire_admin_dashboard(p_token text)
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
    'leads', coalesce((select jsonb_agg(to_jsonb(l) order by l.created_at desc) from blackwire.leads l), '[]'::jsonb),
    'excluded', coalesce((select jsonb_agg(e.lead_id) from blackwire.admin_exclusions e), '[]'::jsonb),
    'references', coalesce((select jsonb_agg(to_jsonb(r) order by r.sector_id) from blackwire.admin_sector_reference r), '[]'::jsonb)
  );
end;
$$;

-- Exclure ou réintégrer des leads dans les statistiques. Renvoie le nombre de leads concernés.
create or replace function public.blackwire_admin_set_excluded(p_token text, p_ids uuid[], p_excluded boolean)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u text := blackwire.admin_session_user(p_token);
  n integer;
begin
  if u is null then
    raise exception 'non autorisé' using errcode = '28000';
  end if;
  if coalesce(array_length(p_ids, 1), 0) > 5000 then
    raise exception 'trop de leads à la fois';
  end if;
  if p_excluded then
    insert into blackwire.admin_exclusions (lead_id, excluded_by)
    select l.id, u from blackwire.leads l where l.id = any (p_ids)
    on conflict (lead_id) do nothing;
  else
    delete from blackwire.admin_exclusions where lead_id = any (p_ids);
  end if;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Enregistrer le repère « recherche » d'un secteur.
create or replace function public.blackwire_admin_set_reference(p_token text, p_sector text, p_values jsonb, p_source text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  u text := blackwire.admin_session_user(p_token);
begin
  if u is null then
    raise exception 'non autorisé' using errcode = '28000';
  end if;
  insert into blackwire.admin_sector_reference as r
    (sector_id, digitalisation, infrastructure, data, ia, competences, source, updated_at, updated_by)
  values (
    p_sector,
    (p_values->>'digitalisation')::numeric, (p_values->>'infrastructure')::numeric, (p_values->>'data')::numeric,
    (p_values->>'ia')::numeric, (p_values->>'competences')::numeric,
    left(coalesce(p_source, ''), 1000), now(), u
  )
  on conflict (sector_id) do update set
    digitalisation = excluded.digitalisation, infrastructure = excluded.infrastructure, data = excluded.data,
    ia = excluded.ia, competences = excluded.competences, source = excluded.source,
    updated_at = now(), updated_by = u;
  return true;
end;
$$;

revoke all on function public.blackwire_admin_dashboard(text) from public;
revoke all on function public.blackwire_admin_set_excluded(text, uuid[], boolean) from public;
revoke all on function public.blackwire_admin_set_reference(text, text, jsonb, text) from public;
grant execute on function public.blackwire_admin_dashboard(text) to anon, authenticated, service_role;
grant execute on function public.blackwire_admin_set_excluded(text, uuid[], boolean) to anon, authenticated, service_role;
grant execute on function public.blackwire_admin_set_reference(text, text, jsonb, text) to anon, authenticated, service_role;
