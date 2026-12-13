-- Vues de consultation des diagnostics Radar (lecture seule, schéma privé).
-- À consulter dans le Table Editor Supabase, schéma « blackwire ».
-- security_invoker : la vue applique les droits de celui qui la lit ; aucun accès public.

create or replace view blackwire.diagnostics
with (security_invoker = true) as
select
  l.created_at                                   as date,
  l.name                                         as nom,
  l.email,
  l.phone                                        as telephone,
  l.role                                         as fonction,
  case l.sector_id
    when 'sante'     then 'Santé'
    when 'liberal'   then 'Professions libérales & expertise'
    when 'industrie' then 'Industrie & logistique'
    when 'retail'    then 'Retail & e-commerce'
    when 'services'  then 'Services & secteur public'
    when 'autre'     then 'Autre secteur'
    else l.sector_id
  end                                            as secteur,
  l.size_id                                      as taille,
  l.global_score                                 as score_global,
  case l.global_level
    when 1 then 'Initial' when 2 then 'Géré' when 3 then 'Défini'
    when 4 then 'Mesuré'  when 5 then 'Optimisé'
  end                                            as niveau,
  (l.axis_scores->>'digitalisation')::numeric    as digitalisation,
  (l.axis_scores->>'infrastructure')::numeric    as infrastructure,
  (l.axis_scores->>'data')::numeric              as data,
  (l.axis_scores->>'ia')::numeric                as ia,
  (l.axis_scores->>'competences')::numeric       as competences,
  l.status                                       as statut,
  l.rdv_mode                                     as rdv,
  l.odoo_lead_id,
  l.framework_version                            as version_referentiel,
  l.sector_id,
  l.id
from blackwire.leads l
where l.source = 'radar'
order by l.created_at desc;

comment on view blackwire.diagnostics is
  'Un diagnostic Radar par ligne, scores par axe en colonnes (0-100).';

-- Repères sectoriels : effectif, médiane et quartiles par secteur et par axe.
-- Une médiane n''est indicative qu''à partir d''environ 20 réponses (colonne fiable).
create or replace view blackwire.benchmark_secteurs
with (security_invoker = true) as
with s as (
  select d.secteur, d.sector_id, a.axe, a.score
  from blackwire.diagnostics d
  cross join lateral (values
    ('0. Global',         d.score_global),
    ('1. Digitalisation', d.digitalisation),
    ('2. Infrastructure', d.infrastructure),
    ('3. Data',           d.data),
    ('4. IA',             d.ia),
    ('5. Compétences',    d.competences)
  ) as a(axe, score)
  where a.score is not null
)
select
  secteur,
  axe,
  count(*)                                                              as n,
  round(avg(score), 1)                                                  as moyenne,
  round((percentile_cont(0.25) within group (order by score))::numeric, 1) as q1,
  round((percentile_cont(0.50) within group (order by score))::numeric, 1) as mediane,
  round((percentile_cont(0.75) within group (order by score))::numeric, 1) as q3,
  count(*) >= 20                                                        as fiable
from s
group by secteur, axe
order by secteur, axe;

comment on view blackwire.benchmark_secteurs is
  'Repères par secteur et par axe. fiable = au moins 20 réponses.';

revoke all on blackwire.diagnostics, blackwire.benchmark_secteurs from public, anon, authenticated;
