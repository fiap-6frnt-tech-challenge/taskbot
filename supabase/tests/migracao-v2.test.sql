-- S1-01 · Migração v2: enums, chaves únicas, gatilhos e views
--
-- Roda contra o Supabase local: pnpm dlx supabase test db
-- Tudo acontece numa transação desfeita no fim: o banco não muda.
--
-- Ids dos dados de teste (final do UUID):
--   0a família Souza · 0b família Lima · a1 Ana (Souza) · b1 Bia (Lima)
--   c1 Lia · c2 Theo (Souza) · d1 tarefa da mochila · e1, e2 ocorrências · f1 experiência
begin;
create extension if not exists pgtap with schema extensions;

select plan(60);

-- ---------------------------------------------------------------------------
-- Enums: os mesmos valores dos tipos do domínio
-- ---------------------------------------------------------------------------

select enum_has_labels('public', 'completion_status',
  array['a_fazer', 'em_andamento', 'pausada', 'aguardando', 'em_revisao', 'feita'],
  'ocorrência: os 6 estados gravados, sem adiada, cancelada nem não realizada');
select enum_has_labels('public', 'redemption_status',
  array['aguardando', 'combinada', 'realizada', 'recusada', 'cancelada'],
  'troca: os 5 estados do ADR-002');
select enum_has_labels('public', 'ledger_kind', array['tarefa', 'bonus', 'troca', 'estorno'],
  'extrato sem ajuste');
select enum_has_labels('public', 'exception_kind', array['adiada', 'cancelada', 'alterada'],
  'exceções do dia');
select enum_has_labels('public', 'confirmation_level', array['automatica', 'responsavel'],
  'confirmação sem o nível de foto (P2)');

-- ---------------------------------------------------------------------------
-- RLS, family_id e permissões
-- ---------------------------------------------------------------------------

select is_empty(
  $$ select tablename from pg_tables where schemaname = 'public' and not rowsecurity $$,
  'toda tabela tem RLS ligada');
select is_empty(
  $$ select t from unnest(array['occurrence_exceptions', 'day_orders', 'piece_ledger', 'achievements',
                                'alerts', 'activity_log', 'child_sessions']) t
      where not exists (select 1 from information_schema.columns c
                         where c.table_schema = 'public' and c.table_name = t and c.column_name = 'family_id') $$,
  'toda tabela nova tem family_id');
select is(
  (select count(*)::integer from pg_class
    where relname in ('child_balances', 'child_skill_xp') and reloptions @> array['security_invoker=true']),
  2, 'as views leem com a RLS de quem consulta (security_invoker)');
select ok(
  not has_table_privilege('authenticated', 'piece_ledger', 'insert')
  and not has_table_privilege('authenticated', 'activity_log', 'insert'),
  'pela API, ninguém escreve no extrato nem no histórico');
select ok(
  not has_table_privilege('authenticated', 'child_sessions', 'select')
  and not has_table_privilege('authenticated', 'child_pins', 'select'),
  'pela API, ninguém lê o PIN nem o vínculo da sessão');

-- ---------------------------------------------------------------------------
-- Dados
-- ---------------------------------------------------------------------------

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'ana@exemplo.test'),
  ('00000000-0000-0000-0000-0000000000b1', 'bia@exemplo.test');
insert into families (id, name) values
  ('00000000-0000-0000-0000-00000000000a', 'Família Souza'),
  ('00000000-0000-0000-0000-00000000000b', 'Família Lima');
insert into guardians (id, family_id, name, email) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-00000000000a', 'Ana', 'ana@exemplo.test'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-00000000000b', 'Bia', 'bia@exemplo.test');
-- Com as colunas que o adaptador atual grava (childToRow)
insert into children (id, family_id, name, birth_date) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000a', 'Lia', '2018-03-10'),
  ('00000000-0000-0000-0000-0000000000c2', '00000000-0000-0000-0000-00000000000a', 'Theo', '2014-07-22');
-- Sem série, vigência e versão, que os gatilhos preenchem
insert into tasks (id, family_id, child_id, title, icon, skill, steps, recurrence, period, time,
                   confirmation, pieces, free_order)
values ('00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-00000000000a',
        '00000000-0000-0000-0000-0000000000c1', 'Arrumar a mochila', 'mochila', 'organizacao', '[]',
        '{"kind": "diaria"}', 'manha', null, 'responsavel', 3, false);

-- ---------------------------------------------------------------------------
-- Tarefas: série, vigência e versão
-- ---------------------------------------------------------------------------

select is((select series_id from tasks where id = '00000000-0000-0000-0000-0000000000d1'),
  '00000000-0000-0000-0000-0000000000d1'::uuid, 'a primeira versão é a própria série');
select is((select starts_on from tasks where id = '00000000-0000-0000-0000-0000000000d1'),
  (now() at time zone 'America/Sao_Paulo')::date, 'a vigência começa hoje, no fuso da família');
select is((select version from tasks where id = '00000000-0000-0000-0000-0000000000d1'), 1,
  'a tarefa nasce na versão 1');

update tasks set title = 'Arrumar a mochila da escola' where id = '00000000-0000-0000-0000-0000000000d1';

select is((select version from tasks where id = '00000000-0000-0000-0000-0000000000d1'), 2,
  'toda escrita soma 1 na versão');
select throws_ok(
  $$ update tasks set pieces = 11 where id = '00000000-0000-0000-0000-0000000000d1' $$,
  '23514', null, 'peças de 1 a 10');
select throws_ok(
  $$ update tasks set choices = '[{"title": "Ler"}, {"title": "Desenhar"}]'
      where id = '00000000-0000-0000-0000-0000000000d1' $$,
  '23514', null, '"Eu escolho" tem 3 opções');
select throws_ok(
  $$ update tasks set steps = '[{"title": "Pegar o estojo"}]',
                      choices = '[{"title": "Ler"}, {"title": "Desenhar"}, {"title": "Montar"}]'
      where id = '00000000-0000-0000-0000-0000000000d1' $$,
  '23514', null, 'tarefa com opções não tem etapas');

-- ---------------------------------------------------------------------------
-- Ocorrências
-- ---------------------------------------------------------------------------

-- Com as colunas que o adaptador atual grava (completionToRow)
insert into task_completions (id, family_id, task_id, child_id, date, status, help_requested,
                              autonomy, approved_by, approved_at)
values ('00000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-00000000000a',
        '00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1',
        '2026-12-03', 'aguardando', false, null, null, null);
insert into task_completions (id, family_id, task_id, child_id, date)
values ('00000000-0000-0000-0000-0000000000e2', '00000000-0000-0000-0000-00000000000a',
        '00000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000c1', '2026-12-04');

select results_eq(
  $$ select title, skill::text, pieces from task_completions where id = '00000000-0000-0000-0000-0000000000e1' $$,
  $$ values ('Arrumar a mochila da escola', 'organizacao', 3) $$,
  'a ocorrência copia o título, a habilidade e as peças da tarefa');
select is((select status::text from task_completions where id = '00000000-0000-0000-0000-0000000000e2'),
  'a_fazer', 'a ocorrência nasce A fazer');
select throws_ok(
  $$ insert into task_completions (family_id, task_id, child_id, date)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000d1',
             '00000000-0000-0000-0000-0000000000c1', '2026-12-03') $$,
  '23505', null, 'uma ocorrência por tarefa e data prevista');
select throws_ok(
  $$ delete from tasks where id = '00000000-0000-0000-0000-0000000000d1' $$,
  '23503', null, 'tarefa com ocorrência não se apaga (é arquivada)');

-- ---------------------------------------------------------------------------
-- Exceções e ordem do dia
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ insert into occurrence_exceptions (family_id, child_id, task_id, date, kind, created_by)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1',
             '00000000-0000-0000-0000-0000000000d1', '2026-12-05', 'adiada',
             '00000000-0000-0000-0000-0000000000a1') $$,
  '23514', null, 'adiar pede a nova data');
select throws_ok(
  $$ insert into occurrence_exceptions (family_id, child_id, task_id, date, kind, new_date, created_by)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1',
             '00000000-0000-0000-0000-0000000000d1', '2026-12-05', 'adiada', '2026-12-05',
             '00000000-0000-0000-0000-0000000000a1') $$,
  '23514', null, 'a nova data vem depois da data prevista');
select throws_ok(
  $$ insert into occurrence_exceptions (family_id, child_id, task_id, date, kind, created_by)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1',
             '00000000-0000-0000-0000-0000000000d1', '2026-12-05', 'alterada',
             '00000000-0000-0000-0000-0000000000a1') $$,
  '23514', null, '"Só hoje" guarda os campos mudados');
select lives_ok(
  $$ insert into occurrence_exceptions (family_id, child_id, task_id, date, kind, new_date, created_by)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1',
             '00000000-0000-0000-0000-0000000000d1', '2026-12-05', 'adiada', '2026-12-06',
             '00000000-0000-0000-0000-0000000000a1') $$,
  'adiar grava a exceção');
select throws_ok(
  $$ insert into occurrence_exceptions (family_id, child_id, task_id, date, kind, created_by)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1',
             '00000000-0000-0000-0000-0000000000d1', '2026-12-05', 'cancelada',
             '00000000-0000-0000-0000-0000000000a1') $$,
  '23505', null, 'uma exceção por ocorrência');

insert into day_orders (family_id, child_id, date, period, task_ids)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', '2026-12-05', 'tarde',
        array['00000000-0000-0000-0000-0000000000d1']::uuid[]);
select throws_ok(
  $$ insert into day_orders (family_id, child_id, date, period, task_ids)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', '2026-12-05',
             'tarde', array[]::uuid[]) $$,
  '23505', null, 'uma ordem por criança, dia e período');

-- ---------------------------------------------------------------------------
-- Extrato
-- ---------------------------------------------------------------------------

insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_by)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 3, 'tarefa',
        '00000000-0000-0000-0000-0000000000e1', 1, '00000000-0000-0000-0000-0000000000a1');

select throws_ok(
  $$ insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 3, 'tarefa',
             '00000000-0000-0000-0000-0000000000e1', 1) $$,
  '23505', null, 'o mesmo lançamento não entra duas vezes');
select lives_ok(
  $$ insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq) values
       ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', -3, 'estorno',
        '00000000-0000-0000-0000-0000000000e1', 1),
       ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 3, 'tarefa',
        '00000000-0000-0000-0000-0000000000e1', 2),
       ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 5, 'bonus',
        '00000000-0000-0000-0000-0000000000c1:2026-11-30', 1) $$,
  'Desfazer e aprovar de novo: estorno e lançamento novo, com seq 2');
select throws_ok(
  $$ insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 0, 'tarefa',
             '00000000-0000-0000-0000-0000000000e2', 1) $$,
  '23514', null, 'lançamento com valor zero é recusado');
select throws_ok(
  $$ insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 5, 'troca',
             '00000000-0000-0000-0000-0000000000f1', 1) $$,
  '23514', null, 'a troca sai do saldo, nunca entra');
select throws_ok(
  $$ insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', -3, 'tarefa',
             '00000000-0000-0000-0000-0000000000e2', 1) $$,
  '23514', null, 'a tarefa entra no saldo, nunca sai');
select throws_ok(
  $$ update piece_ledger set amount = 30 where child_id = '00000000-0000-0000-0000-0000000000c1' $$,
  'P0001', 'acao_nao_permitida', 'o extrato não muda');
select throws_ok(
  $$ delete from piece_ledger where child_id = '00000000-0000-0000-0000-0000000000c1' $$,
  'P0001', 'acao_nao_permitida', 'o extrato não perde linhas');

-- ---------------------------------------------------------------------------
-- Trocas e saldo
-- ---------------------------------------------------------------------------

insert into rewards (id, family_id, title, icon, cost)
values ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-00000000000a', 'Cozinhar juntos', 'panela', 5);
insert into redemptions (family_id, reward_id, child_id, cost)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000f1',
        '00000000-0000-0000-0000-0000000000c1', 5);

select is((select status::text from redemptions where child_id = '00000000-0000-0000-0000-0000000000c1'),
  'aguardando', 'o pedido nasce aguardando');
select throws_ok(
  $$ insert into redemptions (family_id, reward_id, child_id, cost)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000f1',
             '00000000-0000-0000-0000-0000000000c1', 5) $$,
  '23505', null, 'um pedido aguardando por criança e experiência');
select throws_ok(
  $$ update rewards set cost = 501 where id = '00000000-0000-0000-0000-0000000000f1' $$,
  '23514', null, 'experiência custa de 1 a 500 peças');
select results_eq(
  $$ select pieces, reserved, available from child_balances where child_id = '00000000-0000-0000-0000-0000000000c1' $$,
  $$ values (8, 5, 3) $$,
  'saldo: soma do extrato (3 − 3 + 3 + 5), reservado e disponível');
select results_eq(
  $$ select pieces, reserved, available from child_balances where child_id = '00000000-0000-0000-0000-0000000000c2' $$,
  $$ values (0, 0, 0) $$,
  'criança sem lançamento aparece com saldo 0');

-- ---------------------------------------------------------------------------
-- Pontos, conquistas e alertas
-- ---------------------------------------------------------------------------

update task_completions set status = 'feita', autonomy = 'sozinho', xp = 25, approval_seq = 2,
                            approved_by = '00000000-0000-0000-0000-0000000000a1', approved_at = now()
 where id = '00000000-0000-0000-0000-0000000000e1';
update task_completions set xp = 12 where id = '00000000-0000-0000-0000-0000000000e2';

select results_eq(
  $$ select v.skill::text, v.xp from child_skill_xp v
      where v.child_id = '00000000-0000-0000-0000-0000000000c1' order by v.skill $$,
  $$ values ('estudos', 0), ('organizacao', 25), ('autocuidado', 0), ('casa', 0) $$,
  'pontos por habilidade: só as ocorrências feitas, com as 4 habilidades');

insert into achievements (family_id, child_id, key)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'nivel:organizacao:2');
select throws_ok(
  $$ insert into achievements (family_id, child_id, key)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'nivel:organizacao:2') $$,
  '23505', null, 'cada conquista vem uma vez só');

insert into alerts (family_id, child_id, kind, ref_id, data)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'ajuda',
        '00000000-0000-0000-0000-0000000000e2', '{"step": 1}');
select throws_ok(
  $$ insert into alerts (family_id, child_id, kind, ref_id)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'ajuda',
             '00000000-0000-0000-0000-0000000000e2') $$,
  '23505', null, 'um alerta aberto por ocorrência');
update alerts set read_at = now() where ref_id = '00000000-0000-0000-0000-0000000000e2';
select lives_ok(
  $$ insert into alerts (family_id, child_id, kind, ref_id)
     values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'ajuda',
             '00000000-0000-0000-0000-0000000000e2') $$,
  'depois de lido, um novo pedido gera outro alerta');

-- ---------------------------------------------------------------------------
-- Convites
-- ---------------------------------------------------------------------------

insert into guardian_invites (family_id, email, invited_by)
values ('00000000-0000-0000-0000-00000000000a', 'caio@exemplo.test', '00000000-0000-0000-0000-0000000000a1');

select matches((select code from guardian_invites where email = 'caio@exemplo.test'),
  '^[A-HJ-NP-Z2-9]{8}$', 'o convite tem um código de 8 caracteres, sem 0, O, 1 nem I');
select is((select expires_at - created_at from guardian_invites where email = 'caio@exemplo.test'),
  interval '48 hours', 'o convite vale 48 horas');

-- ---------------------------------------------------------------------------
-- Histórico ("Quem fez o quê")
-- ---------------------------------------------------------------------------

-- Ana cria uma tarefa e edita uma experiência direto pela API. Editar a tarefa passa
-- pela RPC update_task (S1-02), que grava o próprio histórico.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated"}', true);
insert into tasks (family_id, child_id, title, icon, skill, recurrence, period, confirmation, pieces)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000c1', 'Escovar os dentes',
        'escova', 'autocuidado', '{"kind": "diaria"}', 'noite', 'automatica', 1);
update rewards set cost = 8 where id = '00000000-0000-0000-0000-0000000000f1';
reset role;

select results_eq(
  $$ select action, entity, actor_guardian_id, child_id from activity_log where family_id = '00000000-0000-0000-0000-00000000000a' and entity in ('tasks', 'rewards') order by id $$,
  $$ values ('criar', 'tasks', '00000000-0000-0000-0000-0000000000a1'::uuid, '00000000-0000-0000-0000-0000000000c1'::uuid),
            ('editar', 'rewards', '00000000-0000-0000-0000-0000000000a1'::uuid, null::uuid) $$,
  'escrita direta da API entra no histórico, com quem fez');
select is((select data from activity_log where family_id = '00000000-0000-0000-0000-00000000000a' and entity = 'rewards' and action = 'editar'),
  '{"antes": {"cost": 5}, "depois": {"cost": 8}}'::jsonb,
  'a edição guarda só o que mudou, com o antes e o depois');
select is((select updated_by from tasks where family_id = '00000000-0000-0000-0000-00000000000a' and title = 'Escovar os dentes'),
  '00000000-0000-0000-0000-0000000000a1'::uuid, 'a tarefa guarda quem alterou');

-- Uma RPC (security definer) grava o próprio histórico: o gatilho não duplica
create function public.teste_rpc_definer() returns void
language sql security definer set search_path = '' as
$$ update public.tasks set icon = 'escova-eletrica' where family_id = '00000000-0000-0000-0000-00000000000a' and title = 'Escovar os dentes' $$;
set local role authenticated;
select public.teste_rpc_definer();
reset role;

select is((select count(*)::integer from activity_log where family_id = '00000000-0000-0000-0000-00000000000a' and entity = 'tasks'), 1,
  'escrita dentro de uma RPC não passa pelo gatilho');
select is((select version from tasks where family_id = '00000000-0000-0000-0000-00000000000a' and title = 'Escovar os dentes'), 2,
  'a escrita da RPC também soma 1 na versão');
select is_empty(
  $$ select 1 from activity_log where family_id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b') and entity = 'children' $$,
  'escrita pela conexão do banco (migração, serviço) não entra no histórico');
select throws_ok(
  $$ update activity_log set action = 'outra' $$,
  'P0001', 'acao_nao_permitida', 'o histórico não muda');
select throws_ok(
  $$ delete from activity_log $$,
  'P0001', 'acao_nao_permitida', 'o histórico não perde linhas');

-- ---------------------------------------------------------------------------
-- Views pela RLS de quem consulta
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated"}', true);
select is_empty($$ select 1 from child_balances $$, 'Bia não vê o saldo da família Souza');
select is_empty($$ select 1 from child_skill_xp $$, 'Bia não vê os pontos da família Souza');
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated"}', true);
select is((select count(*)::integer from child_balances), 2, 'Ana vê o saldo das duas crianças');
reset role;

-- ---------------------------------------------------------------------------
-- Exclusão de dados (S3-03): a cascata passa pelo extrato e pelo histórico
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ delete from children where id = '00000000-0000-0000-0000-0000000000c1' $$,
  'excluir o perfil da Lia leva tarefas, ocorrências, exceções, extrato e histórico dela');
select is_empty(
  $$ select 1 from piece_ledger where child_id = '00000000-0000-0000-0000-0000000000c1'
     union all select 1 from activity_log where child_id = '00000000-0000-0000-0000-0000000000c1'
     union all select 1 from task_completions where child_id = '00000000-0000-0000-0000-0000000000c1' $$,
  'nada da Lia fica no banco');

insert into activity_log (family_id, actor_guardian_id, action, entity)
values ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'criar', 'guardian_invites');
select lives_ok(
  $$ delete from families where id = '00000000-0000-0000-0000-00000000000a' $$,
  'excluir a família leva tudo dela');
select is_empty(
  $$ select 1 from activity_log where family_id = '00000000-0000-0000-0000-00000000000a' $$,
  'nada da família Souza fica no histórico');

select * from finish();
rollback;
