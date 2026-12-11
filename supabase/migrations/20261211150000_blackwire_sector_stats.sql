-- Statistiques sectorielles du Radar, pour situer un répondant face à son secteur.
-- Appelée par le site avec la clé publique : elle ne renvoie que des agrégats anonymes,
-- jamais une ligne individuelle. Les moyennes et percentiles ne sont renvoyés qu'à partir
-- de 5 répondants, pour qu'on ne puisse pas en déduire le score d'une entreprise.
-- Population : diagnostics Radar du référentiel 2.0, une seule réponse (la plus récente) par e-mail.

create or replace function public.blackwire_sector_stats(p_sector text, p_scores jsonb)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with pool as (
    select distinct on (lower(l.email))
      l.global_score::numeric as global,
      l.axis_scores
    from blackwire.leads l
    where l.source = 'radar'
      and l.framework_version = '2.0'
      and l.sector_id = p_sector
      and l.global_score is not null
      and l.axis_scores is not null
    order by lower(l.email), l.created_at desc
  ),
  long as (
    select 'global' as k, p.global as v from pool p
    union all
    select a.key, (p.axis_scores->>a.key)::numeric
    from pool p
    cross join (values ('digitalisation'), ('infrastructure'), ('data'), ('ia'), ('competences')) as a(key)
    where p.axis_scores ? a.key
  ),
  agg as (
    select
      k,
      count(*) as n,
      round(avg(v), 1) as mean,
      -- Part des répondants sous le score donné ; les égalités comptent pour moitié.
      round(100.0 * (
        count(*) filter (where v < (p_scores->>k)::numeric)
        + 0.5 * count(*) filter (where v = (p_scores->>k)::numeric)
      ) / count(*)) as below
    from long
    group by k
  )
  select jsonb_build_object(
    'n', (select count(*) from pool),
    'mean', case when (select count(*) from pool) >= 5
      then (select jsonb_object_agg(k, mean) from agg) end,
    'below', case when (select count(*) from pool) >= 5 and p_scores is not null
      then (select jsonb_object_agg(k, below) from agg where p_scores ? k) end
  );
$$;

comment on function public.blackwire_sector_stats(text, jsonb) is
  'Radar Blackwire : effectif, moyennes et percentiles d''un secteur (agrégats seulement, à partir de 5 répondants).';

revoke all on function public.blackwire_sector_stats(text, jsonb) from public;
grant execute on function public.blackwire_sector_stats(text, jsonb) to anon, authenticated, service_role;
