-- Os privilégios devem existir mesmo sem os GRANTs padrão do Supabase local.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

select ok(not exists (
  select 1 from unnest(array['families', 'guardians', 'guardian_invites', 'children',
    'tasks', 'task_completions', 'occurrence_exceptions', 'day_orders', 'piece_ledger',
    'rewards', 'redemptions', 'school_events', 'achievements', 'activity_log', 'alerts',
    'child_balances', 'child_skill_xp']) as t(name)
  where not has_table_privilege('authenticated', 'public.' || name, 'select')
), 'authenticated pode consultar as tabelas e views da aplicação');
select ok(has_table_privilege('authenticated', 'public.children', 'insert'), 'responsável pode criar crianças');
select ok(has_table_privilege('authenticated', 'public.tasks', 'insert'), 'responsável pode criar tarefas');
select ok(has_table_privilege('authenticated', 'public.rewards', 'insert')
  and has_table_privilege('authenticated', 'public.rewards', 'update'), 'responsável pode criar e editar recompensas');
select ok(has_table_privilege('authenticated', 'public.school_events', 'insert')
  and has_table_privilege('authenticated', 'public.school_events', 'update')
  and has_table_privilege('authenticated', 'public.school_events', 'delete'), 'responsável pode administrar compromissos');
select ok(not has_table_privilege('authenticated', 'public.task_completions', 'insert'), 'ocorrências são gravadas por RPC');
select ok(not has_table_privilege('authenticated', 'public.child_pins', 'select'), 'PINs não são consultados diretamente');
select ok(not has_table_privilege('anon', 'public.children', 'select'), 'papel anon não lê crianças');

select * from finish();
rollback;
