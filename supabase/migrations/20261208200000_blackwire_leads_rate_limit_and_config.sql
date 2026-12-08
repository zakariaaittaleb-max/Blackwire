-- Appliquées sur le projet « Apps » le 2026-12-08 (migrations blackwire_leads_rate_limit
-- et blackwire_config_from_vault).

-- 1) Limite anti-abus dans la fonction d'enregistrement.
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
revoke all on function public.blackwire_record_lead(jsonb) from public, anon, authenticated;
grant execute on function public.blackwire_record_lead(jsonb) to service_role;

-- 2) Configuration secrète de l'Edge Function blackwire-lead, lue dans Supabase Vault.
--    Les valeurs sont créées à part (vault.create_secret), jamais dans le dépôt :
--    blackwire_smtp_pass, blackwire_odoo_api_key (clé MCP Odoo), blackwire_odoo_login.
create or replace function public.blackwire_config()
returns jsonb
language sql
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb)
  from vault.decrypted_secrets
  where name like 'blackwire\_%';
$$;
revoke all on function public.blackwire_config() from public, anon, authenticated;
grant execute on function public.blackwire_config() to service_role;
