-- pnpm dlx supabase test db · toda a preparação é desfeita no fim.
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, is_anonymous) values
  ('8f000000-0000-0000-0000-000000000001', 'alertas-a@example.test', false),
  ('8f000000-0000-0000-0000-000000000002', 'alertas-b@example.test', false);
insert into families (id, name, timezone) values
  ('8f000000-0000-0000-0000-000000000011', 'A', 'America/Sao_Paulo'),
  ('8f000000-0000-0000-0000-000000000012', 'B', 'Pacific/Kiritimati');
insert into guardians (id, family_id, name, email) values
  ('8f000000-0000-0000-0000-000000000001', '8f000000-0000-0000-0000-000000000011', 'A', 'alertas-a@example.test'),
  ('8f000000-0000-0000-0000-000000000002', '8f000000-0000-0000-0000-000000000012', 'B', 'alertas-b@example.test');
insert into children (id, family_id, name, birth_date) values
  ('8f000000-0000-0000-0000-000000000021', '8f000000-0000-0000-0000-000000000011', 'A', '2018-01-01'),
  ('8f000000-0000-0000-0000-000000000022', '8f000000-0000-0000-0000-000000000012', 'B', '2018-01-01');
insert into school_events (id, family_id, child_id, kind, title, date) values
  ('8f000000-0000-0000-0000-000000000031', '8f000000-0000-0000-0000-000000000011', '8f000000-0000-0000-0000-000000000021', 'prova', 'Amanhã A', (now() at time zone 'America/Sao_Paulo')::date + 1),
  ('8f000000-0000-0000-0000-000000000032', '8f000000-0000-0000-0000-000000000012', '8f000000-0000-0000-0000-000000000022', 'evento', 'Amanhã B', (now() at time zone 'Pacific/Kiritimati')::date + 1),
  ('8f000000-0000-0000-0000-000000000033', '8f000000-0000-0000-0000-000000000011', '8f000000-0000-0000-0000-000000000021', 'evento', 'Depois', (now() at time zone 'America/Sao_Paulo')::date + 2);

select private.create_tomorrow_school_alerts();
select private.create_tomorrow_school_alerts();
select is((select count(*)::int from alerts where ref_id in ('8f000000-0000-0000-0000-000000000031', '8f000000-0000-0000-0000-000000000032')), 2, 'um alerta por evento no fuso de cada família');
select is((select count(*)::int from alerts where ref_id = '8f000000-0000-0000-0000-000000000033'), 0, 'evento depois de amanhã não gera alerta');
update alerts set read_at = now() where ref_id = '8f000000-0000-0000-0000-000000000031';
select private.create_tomorrow_school_alerts();
select is((select count(*)::int from alerts where ref_id = '8f000000-0000-0000-0000-000000000031'), 1, 'não recria alerta já lido');
select ok(exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'alerts'), 'alertas publicados no Realtime');
select ok(exists (select 1 from cron.job where jobname = 'alertas-agenda-amanha'), 'geração da agenda está agendada');

select set_config('request.jwt.claims', '{"sub":"8f000000-0000-0000-0000-000000000002","role":"authenticated","is_anonymous":false}', true);
set local role authenticated;
select is((select count(*)::int from alerts where ref_id = '8f000000-0000-0000-0000-000000000031'), 0, 'responsável B não lê alertas da família A');
with changed as (update alerts set read_at = now() where ref_id = '8f000000-0000-0000-0000-000000000031' returning 1)
select is((select count(*)::int from changed), 0, 'responsável B não altera alertas da família A');
reset role;

select * from finish();
rollback;
