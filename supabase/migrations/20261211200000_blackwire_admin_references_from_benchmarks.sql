-- Espace admin : les repères « recherche » par secteur reprennent les repères sourcés du Radar
-- (blackwire.benchmarks, zone Maroc) pour les 10 secteurs, à la place des hypothèses de départ.
-- Seules les lignes jamais modifiées depuis l'admin (updated_by = 'initialisation') sont remplacées.
-- Appliquée sur le projet Supabase « Apps » (mzqleykmqbotbmwbgfpb) le 2026-12-11.

insert into blackwire.admin_sector_reference as r
  (sector_id, digitalisation, infrastructure, data, ia, competences, source, updated_at, updated_by)
select
  b.sector_id,
  max(b.value) filter (where b.axis = 'digitalisation'),
  max(b.value) filter (where b.axis = 'infrastructure'),
  max(b.value) filter (where b.axis = 'data'),
  max(b.value) filter (where b.axis = 'ia'),
  max(b.value) filter (where b.axis = 'competences'),
  left(
    'Repère Radar Maroc (' || max(b.status) filter (where b.axis = 'global') || ') : '
      || coalesce((select string_agg(s->>'name', ' ; ')
                   from jsonb_array_elements(max(b.sources::text) filter (where b.axis = 'global')::jsonb) s), ''),
    1000),
  now(),
  'initialisation'
from blackwire.benchmarks b
where b.zone = 'maroc' and b.sector_id <> 'tous'
group by b.sector_id
on conflict (sector_id) do update set
  digitalisation = excluded.digitalisation,
  infrastructure = excluded.infrastructure,
  data = excluded.data,
  ia = excluded.ia,
  competences = excluded.competences,
  source = excluded.source,
  updated_at = excluded.updated_at
where r.updated_by = 'initialisation';
