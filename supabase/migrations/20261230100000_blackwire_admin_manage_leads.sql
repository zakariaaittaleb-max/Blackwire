-- Gestion des leads depuis /admin : suppression et changement de statut.
-- Réservé à un administrateur connecté (jeton de session). Aucune autre colonne d'un lead n'est modifiable.
-- Les exclusions des statistiques liées à un lead supprimé partent avec lui (on delete cascade).

create or replace function public.blackwire_admin_delete_leads(p_token text, p_ids uuid[])
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if blackwire.admin_session_user(p_token) is null then
    raise exception 'non autorisé' using errcode = '28000';
  end if;
  if coalesce(array_length(p_ids, 1), 0) = 0 or array_length(p_ids, 1) > 5000 then
    raise exception 'sélection invalide' using errcode = '22023';
  end if;
  with d as (delete from blackwire.leads where id = any(p_ids) returning 1)
  select count(*)::integer into n from d;
  return n;
end;
$$;

create or replace function public.blackwire_admin_set_status(p_token text, p_ids uuid[], p_status text)
returns integer
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  if blackwire.admin_session_user(p_token) is null then
    raise exception 'non autorisé' using errcode = '28000';
  end if;
  if p_status not in ('nouveau', 'rappele', 'rdv', 'client', 'perdu') then
    raise exception 'statut invalide' using errcode = '22023';
  end if;
  if coalesce(array_length(p_ids, 1), 0) = 0 or array_length(p_ids, 1) > 5000 then
    raise exception 'sélection invalide' using errcode = '22023';
  end if;
  with u as (update blackwire.leads set status = p_status where id = any(p_ids) returning 1)
  select count(*)::integer into n from u;
  return n;
end;
$$;

revoke all on function public.blackwire_admin_delete_leads(text, uuid[]) from public;
revoke all on function public.blackwire_admin_set_status(text, uuid[], text) from public;
grant execute on function public.blackwire_admin_delete_leads(text, uuid[]) to anon, authenticated, service_role;
grant execute on function public.blackwire_admin_set_status(text, uuid[], text) to anon, authenticated, service_role;
