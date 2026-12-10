-- Précision du secteur quand le répondant choisit « Autre ».

alter table blackwire.leads
  add column if not exists sector_other text check (char_length(sector_other) <= 60);

-- Même fonction que la migration 20261209120000 (limite anti-abus et périmètre inclus), avec la précision du secteur.
create or replace function public.blackwire_record_lead(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  -- Limite anti-abus : la fonction d'entrée est publique, comme le formulaire du site.
  if (select count(*) from blackwire.leads where email = lower(p->>'email') and created_at > now() - interval '1 hour') >= 5
     or (select count(*) from blackwire.leads where created_at > now() - interval '10 minutes') >= 60 then
    raise exception 'rate_limited';
  end if;

  insert into blackwire.leads (
    source, name, email, phone, role, rdv_mode, sector_id, sector_other, size_id, subject, message,
    answers, global_score, global_level, axis_scores, roadmap, framework_version, consent,
    scope_type, scope_name
  ) values (
    p->>'source', p->>'name', lower(p->>'email'), nullif(p->>'phone', ''), p->>'role', p->>'rdv_mode',
    p->>'sector_id', nullif(p->>'sector_other', ''), p->>'size_id', p->>'subject', p->>'message',
    p->'answers', (p->>'global_score')::numeric, (p->>'global_level')::smallint,
    p->'axis_scores', p->'roadmap', p->>'framework_version', coalesce((p->>'consent')::boolean, false),
    p->>'scope_type', p->>'scope_name'
  )
  returning id into new_id;
  return new_id;
end;
$$;
revoke all on function public.blackwire_record_lead(jsonb) from public, anon, authenticated;
grant execute on function public.blackwire_record_lead(jsonb) to service_role;
