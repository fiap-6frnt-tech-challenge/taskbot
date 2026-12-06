-- Postgres Changes aplica a RLS de alerts para cada assinante autenticado.
alter publication supabase_realtime add table public.alerts;

-- Uma lembrança por evento e data, mesmo que ela já tenha sido lida.
create unique index alerts_agenda_event_date on public.alerts (ref_id, (data ->> 'data'))
  where kind = 'agenda';

-- O resumo diário continua calculado. A lembrança da agenda é persistida para
-- sobreviver ao fechamento do app. A data de amanhã usa o fuso de cada família.
create function private.create_tomorrow_school_alerts()
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.alerts (family_id, child_id, kind, ref_id, data)
  select e.family_id, e.child_id, 'agenda', e.id::text,
         jsonb_build_object('titulo', e.title, 'data', e.date, 'horario', e.time)
    from public.school_events e
    join public.families f on f.id = e.family_id
   where e.date = (now() at time zone f.timezone)::date + 1
  on conflict do nothing;
$$;

revoke all on function private.create_tomorrow_school_alerts() from public, anon, authenticated;

-- Repetir a cada hora também contempla eventos criados depois da meia-noite e
-- fusos que não são múltiplos inteiros de hora. A chave acima impede duplicação.
select cron.schedule('alertas-agenda-amanha', '0 * * * *', 'select private.create_tomorrow_school_alerts()');
