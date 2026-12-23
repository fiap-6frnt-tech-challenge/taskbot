-- S1-02 · Papéis, políticas, acesso da criança e RPCs atômicas
--
-- Roda contra o Supabase local: pnpm dlx supabase test db
-- Tudo acontece numa transação desfeita no fim: o banco não muda.
--
-- As sessões são simuladas com o papel authenticated e o JWT em request.jwt.claims,
-- como a API do Supabase faz. Chamadas em paralelo (duas aprovações ao mesmo tempo)
-- precisam de conexões separadas e ficam para os testes de integração (S2-01).
--
-- Ids (final do UUID): 0a Souza · 0b Lima · a1 Ana · a2 Caio (Souza) · b1 Bia (Lima)
--   c1 Lia · c2 Theo (Souza) · c3 Bento (Lima) · 91 a 93 sessões anônimas
--   d1 mochila · d2 escova · d3 tarefa do Theo · d4 tarefa do Bento · d5 "Eu escolho"
--   d6 regar (só hoje na semana) · d7 ler · d8 tarefa antiga · d9 bônus (semana passada)
--   f1 filme · f2 cozinhar (selo de família) · f3 experiência da Lima
begin;
create extension if not exists pgtap with schema extensions;

select plan(164);

-- ---------------------------------------------------------------------------
-- Apoio dos testes (some no rollback)
-- ---------------------------------------------------------------------------

create schema teste;
grant usage on schema teste to authenticated;

create function teste.u(s text) returns uuid language sql immutable as
$$ select ('00000000-0000-0000-0000-' || lpad(s, 12, '0'))::uuid $$;

create function teste.hoje() returns date language sql stable as
$$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- Entra como o usuário: responsável (anon = false) ou sessão anônima
create function teste.como(sub text, anon boolean default false) returns void language sql as $$
  select set_config('request.jwt.claims',
           jsonb_build_object('sub', teste.u(sub), 'role', 'authenticated', 'is_anonymous', anon)::text, true);
  select set_config('role', 'authenticated', true);
$$;

-- Ocorrência (tarefa, data prevista), lida sem a RLS
create function teste.occ(task text, d date default null) returns uuid language sql stable security definer as
$$ select id from public.task_completions where task_id = teste.u(task) and date = coalesce(d, teste.hoje()) $$;

-- O erro de uma chamada: código e o JSON do detail
create function teste.erro(q text) returns jsonb language plpgsql as $$
declare
  msg text;
  det text;
begin
  execute q;
  return null;
exception when others then
  get stacked diagnostics msg = message_text, det = pg_exception_detail;
  return jsonb_build_object('erro', msg) || coalesce(nullif(det, '')::jsonb, '{}'::jsonb);
end $$;

create function teste.saldo(kid text) returns integer language sql stable security definer as
$$ select available from public.child_balances where child_id = teste.u(kid) $$;

-- Cada RPC por papel, com argumentos vazios: o papel é conferido antes de tudo
create function teste.rpcs_do_responsavel() returns text[] language sql immutable as $$
  select array[
    'approve_completion(null::uuid, null::autonomy)', 'approve_in_batch(null::uuid[], null::autonomy)',
    'review_completion(null::uuid)', 'undo_approval(null::uuid)', 'correct_autonomy(null::uuid, null::autonomy)',
    'postpone_occurrence(null::uuid, null::date, null::date)', 'cancel_occurrence(null::uuid, null::date)',
    'save_exception_if_absent(null::uuid, null::date, null::date)', 'restore_occurrence(null::uuid, null::date)',
    'save_today_exception_if_absent(null::uuid, null::date, null::integer, null::jsonb)',
    'update_task(null::uuid, null::integer, null::jsonb)', 'archive_task(null::uuid, null::integer)',
    'decide_redemption(null::uuid, null::boolean)', 'complete_redemption(null::uuid)',
    'reschedule_redemption(null::uuid, null::date)',
    'set_child_pin(null::uuid, null::text)', 'create_invite(null::text)', 'revoke_invite(null::uuid)',
    'delete_child(null::uuid)', 'delete_family(null::uuid)',
    'load_example_family(null::text)', 'example_children()']
$$;
create function teste.rpcs_da_crianca() returns text[] language sql immutable as $$
  select array[
    'choose_option(null::uuid, null::date, null::smallint)', 'start_task(null::uuid, null::date)',
    'advance_step(null::uuid, null::integer)', 'pause_task(null::uuid, null::integer)', 'resume_task(null::uuid)',
    'request_help()', 'request_help_with_elapsed(null::uuid, null::date, null::integer, null::integer)', 'submit_task(null::uuid, null::date)',
    'reorder_day(null::date, null::day_period, null::uuid[])', 'request_redemption(null::uuid)',
    'cancel_redemption(null::uuid)', 'mark_achievement_seen(null::text[])']
$$;
-- As chamadas que não respondem o código esperado
create function teste.papel_errado(calls text[], expected text) returns text[] language sql as $$
  select coalesce(array_agg(c || ' → ' || coalesce(teste.erro('select ' || c) ->> 'erro', 'sem erro')), '{}')
    from unnest(calls) c
   where teste.erro('select ' || c) ->> 'erro' is distinct from expected
$$;

-- Pedido mais recente de uma experiência e código de um convite, lidos sem a RLS
create function teste.pedido(reward text) returns uuid language sql stable security definer as
$$ select id from public.redemptions where reward_id = teste.u(reward) order by requested_at desc, id limit 1 $$;
create function teste.codigo(email text) returns text language sql stable security definer as
$$ select code from public.guardian_invites where guardian_invites.email = codigo.email $$;

-- ---------------------------------------------------------------------------
-- Dados
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, is_anonymous) values
  (teste.u('a1'), 'ana@exemplo.test', false),
  (teste.u('a2'), 'caio@exemplo.test', false),
  (teste.u('b1'), 'bia@exemplo.test', false),
  (teste.u('a3'), 'dani@exemplo.test', false),
  (teste.u('a4'), 'edu@exemplo.test', false),
  (teste.u('91'), null, true),
  (teste.u('92'), null, true),
  (teste.u('93'), null, true);
insert into families (id, name) values (teste.u('0a'), 'Família Souza'), (teste.u('0b'), 'Família Lima');
insert into guardians (id, family_id, name, email) values
  (teste.u('a1'), teste.u('0a'), 'Ana', 'ana@exemplo.test'),
  (teste.u('a2'), teste.u('0a'), 'Caio', 'caio@exemplo.test'),
  (teste.u('b1'), teste.u('0b'), 'Bia', 'bia@exemplo.test');
insert into children (id, family_id, name, birth_date) values
  (teste.u('c1'), teste.u('0a'), 'Lia', '2018-03-10'),
  (teste.u('c2'), teste.u('0a'), 'Theo', '2014-07-22'),
  (teste.u('c3'), teste.u('0b'), 'Bento', '2017-01-05');
insert into tasks (id, family_id, child_id, title, icon, skill, steps, recurrence, period, time, confirmation, pieces, choices, starts_on)
values
  (teste.u('d1'), teste.u('0a'), teste.u('c1'), 'Arrumar a mochila', 'mochila', 'organizacao',
   '[{"title": "Pegar o estojo"}, {"title": "Guardar cadernos"}, {"title": "Fechar o zíper"}]',
   '{"kind": "diaria"}', 'noite', '19:30', 'responsavel', 3, null, null),
  (teste.u('d2'), teste.u('0a'), teste.u('c1'), 'Escovar os dentes', 'escova', 'autocuidado', '[]',
   '{"kind": "diaria"}', 'manha', '07:10', 'automatica', 1, null, null),
  (teste.u('d3'), teste.u('0a'), teste.u('c2'), 'Estudar frações', 'livro', 'estudos', '[]',
   '{"kind": "diaria"}', 'tarde', null, 'responsavel', 2, null, null),
  (teste.u('d4'), teste.u('0b'), teste.u('c3'), 'Regar a horta', 'regador', 'casa', '[]',
   '{"kind": "diaria"}', 'tarde', null, 'responsavel', 2, null, null),
  (teste.u('d5'), teste.u('0a'), teste.u('c1'), 'Atividade da noite', 'estrela', 'casa', '[]',
   '{"kind": "diaria"}', 'noite', null, 'responsavel', 3,
   '[{"title": "Montar quebra-cabeça", "icon": "peca"}, {"title": "Desenhar uma invenção", "icon": "lapis"},
     {"title": "Ajudar no jantar", "icon": "panela"}]', null),
  (teste.u('d6'), teste.u('0a'), teste.u('c1'), 'Regar as plantas', 'regador', 'casa', '[]',
   jsonb_build_object('kind', 'semanal', 'weekdays', jsonb_build_array(extract(dow from teste.hoje())::integer)),
   'tarde', '17:00', 'responsavel', 3, null, null),
  (teste.u('d7'), teste.u('0a'), teste.u('c1'), 'Ler 10 páginas', 'livro', 'estudos', '[]',
   '{"kind": "diaria"}', 'tarde', null, 'responsavel', 2, null, null),
  (teste.u('d8'), teste.u('0a'), teste.u('c1'), 'Guardar os brinquedos', 'caixa', 'organizacao', '[]',
   '{"kind": "diaria"}', 'tarde', null, 'responsavel', 1, null, teste.hoje() - 30),
  (teste.u('d9'), teste.u('0a'), teste.u('c1'), 'Arrumar a cama', 'cama', 'organizacao', '[]',
   '{"kind": "diaria"}', 'manha', null, 'responsavel', 1, null, teste.hoje() - 30),
  -- Só amanhã na semana: hoje ela não acontece
  (teste.u('da'), teste.u('0a'), teste.u('c1'), 'Separar a roupa', 'camiseta', 'autocuidado', '[]',
   jsonb_build_object('kind', 'semanal', 'weekdays', jsonb_build_array(extract(dow from teste.hoje() + 1)::integer)),
   'noite', null, 'responsavel', 1, null, null);
-- Ordem livre, à tarde
insert into tasks (id, family_id, child_id, title, icon, skill, recurrence, period, confirmation, pieces, free_order) values
  (teste.u('db'), teste.u('0a'), teste.u('c1'), 'Arrumar o quarto', 'quarto', 'organizacao', '{"kind": "diaria"}',
   'tarde', 'responsavel', 1, true),
  (teste.u('dc'), teste.u('0a'), teste.u('c1'), 'Organizar os brinquedos', 'caixa', 'organizacao', '{"kind": "diaria"}',
   'tarde', 'responsavel', 1, true);
insert into rewards (id, family_id, title, icon, cost, family_seal) values
  (teste.u('f1'), teste.u('0a'), 'Escolher o filme da sexta', 'pipoca', 10, false),
  (teste.u('f2'), teste.u('0a'), 'Cozinhar juntos', 'panela', 35, true),
  (teste.u('f3'), teste.u('0b'), 'Passeio no parque', 'arvore', 5, false),
  (teste.u('f4'), teste.u('0a'), 'Montar um kit de robótica', 'robo', 15, false);
-- Saldo inicial: Lia 12 peças, Theo 40
insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq) values
  (teste.u('0a'), teste.u('c1'), 12, 'tarefa', 'saldo-inicial-lia', 1),
  (teste.u('0a'), teste.u('c2'), 40, 'tarefa', 'saldo-inicial-theo', 1);

-- ---------------------------------------------------------------------------
-- Estrutura: toda política declara o papel, e só quem tem sessão chama as RPCs
-- ---------------------------------------------------------------------------

select is_empty(
  $$ select tablename, policyname from pg_policies
      where schemaname = 'public'
        and coalesce(qual, '') || coalesce(with_check, '') not like '%is_guardian%'
        and coalesce(qual, '') || coalesce(with_check, '') not like '%current_child_id%'
        and coalesce(qual, '') || coalesce(with_check, '') not like '%uid()%' $$,
  'nenhuma política compara só a família');
select is_empty(
  $$ select t.tablename from pg_tables t
      where t.schemaname = 'public'
        and t.tablename not in ('child_pins', 'child_sessions')
        and not exists (select 1 from pg_policies p where p.tablename = t.tablename and p.policyname like 'responsavel:%') $$,
  'toda tabela, menos PIN e sessão, tem política do responsável');
select is_empty(
  $$ select p.proname from pg_proc p
      where p.pronamespace = 'public'::regnamespace and p.prosecdef
        and (has_function_privilege('anon', p.oid, 'execute') or not has_function_privilege('authenticated', p.oid, 'execute')) $$,
  'toda RPC: anon não executa, authenticated executa (P06)');
select is_empty(
  $$ select p.proname from pg_proc p
      where p.pronamespace = 'public'::regnamespace and p.prosecdef
        and not ('search_path=public' = any(p.proconfig) or 'search_path=public, extensions' = any(p.proconfig)
                 or 'search_path=""' = any(p.proconfig)) $$,
  'toda RPC tem search_path fixo');
select is(
  (select array_agg(p.proname::text order by p.proname) from pg_proc p
    where p.pronamespace = 'public'::regnamespace and p.prosecdef
      and p.proname::text <> all(array[
        'is_guardian', 'current_child_id', 'current_family_id', 'sign_in_child', 'sign_out_child',
        'create_family', 'accept_invite'])
      and not exists (select 1 from unnest(teste.rpcs_do_responsavel() || teste.rpcs_da_crianca()) c
                       where c like p.proname || '(%')),
  null, 'toda RPC está na lista por papel deste teste');
select ok(not has_function_privilege('authenticated', 'private.complete_occurrence(task_completions, autonomy, uuid)', 'execute'),
  'as funções internas não são chamáveis pela API');
select hasnt_function('public', 'verify_child_pin', 'verify_child_pin sai: conferia o PIN sem limite');
select is((select count(*)::integer from cron.job where jobname = 'limpar-anonimos'), 1,
  'a limpeza dos anônimos está agendada');

-- ---------------------------------------------------------------------------
-- PIN e sessão da criança (P09 a P12)
-- ---------------------------------------------------------------------------

select teste.como('a1');
select set_child_pin(teste.u('c1'), '1234');
select set_child_pin(teste.u('c2'), '4321');
select throws_ok($$ select set_child_pin(teste.u('c1'), '12a4') $$, 'P0001', 'dados_invalidos', 'PIN tem 4 dígitos');
select teste.como('b1');
select throws_ok($$ select set_child_pin(teste.u('c1'), '0000') $$, 'P0001', 'fora_da_familia',
  'responsável de outra família não troca o PIN');
select throws_ok($$ select sign_in_child(teste.u('c3'), '0000') $$, 'P0001', 'sessao_nao_anonima',
  'a sessão do responsável não vira sessão de criança (P10)');

select teste.como('91', true);
select is(sign_in_child(teste.u('c1'), '0000') - 'bloqueado_ate',
  '{"ok": false, "motivo": "pin_incorreto", "tentativas_restantes": 4}'::jsonb, 'PIN errado conta a tentativa');
select sign_in_child(teste.u('c1'), '0000');
select teste.como('93', true);
select is(sign_in_child(teste.u('c1'), '0000') ->> 'tentativas_restantes', '2',
  'outra sessão anônima não zera o contador: ele é da criança');
select sign_in_child(teste.u('c1'), '0000');
select is(sign_in_child(teste.u('c1'), '0000') ->> 'motivo', 'bloqueado', 'o 5º erro bloqueia');
select is(sign_in_child(teste.u('c1'), '1234') ->> 'motivo', 'bloqueado', 'no bloqueio, nem o PIN certo entra');
select is(sign_in_child(teste.u('c9'), '1234') ->> 'motivo', 'pin_incorreto',
  'criança inexistente responde como PIN errado');

select teste.como('a1');
select set_child_pin(teste.u('c1'), '1234');
reset role;
select is((select failed_attempts::integer from child_pins where child_id = teste.u('c1')), 0,
  'trocar o PIN zera o contador e o bloqueio (P12)');
select is((select pin_hash ~ '^\$2[aby]\$' from child_pins where child_id = teste.u('c1')), true,
  'o PIN fica só como hash bcrypt');

select teste.como('91', true);
select is(sign_in_child(teste.u('c1'), '1234') ->> 'ok', 'true', 'PIN certo vincula a sessão');
select teste.como('92', true);
select sign_in_child(teste.u('c2'), '4321');
select teste.como('93', true);
select throws_ok($$ select start_task(teste.u('d1'), teste.hoje()) $$, 'P0001', 'so_crianca',
  'sessão anônima sem vínculo não chama RPC da criança');
select throws_ok($$ select create_family('Família X', 'X') $$, 'P0001', 'so_responsavel',
  'sessão anônima não cria família (P10)');

-- ---------------------------------------------------------------------------
-- Leitura por papel (P01 a P04, P07 e P08)
-- ---------------------------------------------------------------------------

select teste.como('93', true);
select is((select count(*)::integer from tasks) + (select count(*)::integer from children)
          + (select count(*)::integer from families) + (select count(*)::integer from child_balances), 0,
  'sessão anônima sem vínculo não lê nada (P01)');
select throws_ok($$ select * from child_pins $$, '42501', null, 'ninguém lê o hash do PIN (P01)');

select teste.como('91', true);
select results_eq($$ select id from children $$, $$ values (teste.u('c1')) $$, 'Lia lê só o próprio perfil');
select is((select count(*)::integer from tasks where child_id <> teste.u('c1')), 0, 'Lia não lê as tarefas do Theo (P02)');
select is((select count(*)::integer from tasks), 10, 'Lia lê as próprias tarefas');
select is((select count(*)::integer from families), 1, 'Lia lê a própria família (o fuso)');
select results_eq($$ select child_id from child_balances $$, $$ values (teste.u('c1')) $$,
  'Lia vê só o próprio saldo (P08)');
select is((select count(*)::integer from guardians) + (select count(*)::integer from guardian_invites)
          + (select count(*)::integer from alerts) + (select count(*)::integer from activity_log), 0,
  'Lia não lê responsáveis, convites, alertas nem histórico (P03)');
select results_eq($$ select id from rewards order by id $$, $$ values (teste.u('f1')), (teste.u('f2')), (teste.u('f4')) $$,
  'Lia lê as experiências ativas da família');
select throws_ok(
  $$ insert into tasks (family_id, child_id, title, icon, skill, recurrence, period, confirmation, pieces)
     values (teste.u('0a'), teste.u('c1'), 'X', 'x', 'casa', '{"kind": "diaria"}', 'tarde', 'automatica', 1) $$,
  '42501', null, 'Lia não grava direto (P04)');
select is_empty($$ update children set name = 'Lia Souza' returning 1 $$, 'o update da Lia atinge 0 linha (P04)');
select is_empty($$ update guardians set preferences = '{"fontScale": 4}' returning 1 $$, 'Lia não muda as preferências dos responsáveis (S3-07)');
select is(teste.papel_errado(teste.rpcs_do_responsavel(), 'so_responsavel'), '{}'::text[],
  'Lia chama cada RPC de responsável e recebe so_responsavel (P05)');

select teste.como('a1');
select is(teste.papel_errado(teste.rpcs_da_crianca(), 'so_crianca'), '{}'::text[],
  'o responsável chama cada RPC da criança e recebe so_crianca (P05)');
select is((select count(*)::integer from guardians), 2, 'Ana lê os responsáveis da família');
select results_eq($$ update guardians set preferences = '{"fontScale": 2}' returning id $$, $$ values (teste.u('a1')) $$,
  'Ana grava as próprias preferências, e as de Caio não mudam (S3-07)');
select throws_ok($$ update guardians set email = 'outro@exemplo.test' $$, '42501', null, 'o e-mail não entra na escrita direta');

select teste.como('b1');
select is((select count(*)::integer from tasks), 1, 'Bia lê só as tarefas da família Lima (P07)');
select is((select count(*)::integer from child_balances), 1, 'Bia lê só o saldo da família Lima (P08)');
select throws_ok(
  $$ insert into tasks (family_id, child_id, title, icon, skill, recurrence, period, confirmation, pieces)
     values (teste.u('0b'), teste.u('c1'), 'X', 'x', 'casa', '{"kind": "diaria"}', 'tarde', 'automatica', 1) $$,
  '42501', null, 'Bia não cria tarefa para a criança de outra família');

-- ---------------------------------------------------------------------------
-- Execução guiada e fila de confirmação (C01 a C03, C07, C08 e ADR-001)
-- ---------------------------------------------------------------------------

select teste.como('91', true);
select is((start_task(teste.u('d1'), teste.hoje())).status::text, 'em_andamento', 'Começar leva a Em andamento');
select is((start_task(teste.u('d1'), teste.hoje())).step_index::integer, 0, 'Começar de novo devolve o estado atual');
select pause_task(teste.occ('d1'), 22);
select resume_task(teste.occ('d1'));
select is((advance_step(teste.occ('d1'), 0)).step_index::integer, 1, 'Fiz este passo avança');
select is((select elapsed_seconds from task_completions where id = teste.occ('d1')), 0, 'avançar reinicia o tempo da etapa');
select pause_task(teste.occ('d1'), 42);
select resume_task(teste.occ('d1'));
select is((advance_step(teste.occ('d1'), 0)).step_index::integer, 1, 'dois toques avançam uma etapa só');
select is((select elapsed_seconds from task_completions where id = teste.occ('d1')), 42, 'repetir toque não reinicia o tempo da etapa atual');
select throws_ok($$ select advance_step(teste.occ('d1'), 2) $$, 'P0001', 'acao_nao_permitida', 'não se salta uma etapa');
select throws_ok($$ select submit_task(teste.u('d1'), teste.hoje()) $$, 'P0001', 'acao_nao_permitida',
  'Terminei antes da última etapa');
select advance_step(teste.occ('d1'), 1);
select is((submit_task(teste.u('d1'), teste.hoje())).status::text, 'aguardando', 'Terminei vai para a fila');
select is((submit_task(teste.u('d1'), teste.hoje())).status::text, 'aguardando', 'Terminei de novo devolve o estado');
reset role;
select is((select count(*)::integer from alerts where kind = 'aguardando' and ref_id = teste.occ('d1')::text), 1,
  'dois toques em Terminei: um alerta (C01)');
select is((select title from task_completions where id = teste.occ('d1')), 'Arrumar a mochila',
  'o primeiro registro copia o título');

select teste.como('a1');
select is((approve_completion(teste.occ('d1'), 'sozinho')).xp::integer, 25, 'aprovar credita os pontos da autonomia');
select is((approve_completion(teste.occ('d1'), 'sozinho')).status::text, 'feita',
  'Ana aprova duas vezes: devolve o estado (C03)');
reset role;
select results_eq(
  $$ select amount, seq, created_by from piece_ledger where kind = 'tarefa' and ref_id = teste.occ('d1')::text $$,
  $$ values (3, 1, teste.u('a1')) $$, 'um lançamento, com quem aprovou');
select is(teste.saldo('c1'), 15, 'saldo da Lia: 12 + 3');

select teste.como('a2');
select is(teste.erro($$ select approve_completion(teste.occ('d1'), 'sozinho') $$) - 'em',
  '{"erro": "status_invalido", "por": "Ana", "estado": "feita"}'::jsonb,
  'Caio chega depois: status_invalido, por Ana (C02)');
select is((correct_autonomy(teste.occ('d1'), 'com_ajuda')).xp::integer, 25, 'corrigir para baixo não tira pontos (C08)');
reset role;
select is((select data -> 'depois' from activity_log where action = 'corrigir_autonomia'),
  '{"autonomia": "com_ajuda", "pontos": 25}'::jsonb, 'a correção guarda o antes e o depois');

select teste.como('a1');
select is((undo_approval(teste.occ('d1'))).status::text, 'aguardando', 'Desfazer devolve à fila');
select is((undo_approval(teste.occ('d1'))).xp::integer, 0, 'Desfazer de novo devolve o estado');
select teste.como('a2');
select throws_ok($$ select undo_approval(teste.occ('d1')) $$, 'P0001', 'status_invalido',
  'Caio desfaz depois de Ana: status_invalido');
select is((approve_completion(teste.occ('d1'), 'com_lembrete')).approval_seq, 2, 'aprovar de novo: aprovação 2');
reset role;
select results_eq(
  $$ select kind::text, amount, seq from piece_ledger where ref_id = teste.occ('d1')::text order by id $$,
  $$ values ('tarefa', 3, 1), ('estorno', -3, 1), ('tarefa', 3, 2) $$,
  'o estorno usa o seq da aprovação desfeita, e a nova aprovação gera lançamentos novos (C07)');
update task_completions set approved_at = now() - interval '11 minutes' where id = teste.occ('d1');
select teste.como('a2');
select is(teste.erro($$ select undo_approval(teste.occ('d1')) $$),
  '{"erro": "acao_nao_permitida", "motivo": "prazo"}'::jsonb, 'Desfazer depois de 10 minutos (C07)');
select is((correct_autonomy(teste.occ('d1'), 'sozinho')).xp::integer, 25, 'corrigir para cima sobe os pontos');
select is((correct_autonomy(teste.occ('d1'), 'sozinho')).xp::integer, 25, 'corrigir de novo soma uma vez (C08)');

-- Confirmação automática
select teste.como('91', true);
select results_eq(
  $$ select status::text, autonomy::text, approved_by from submit_task(teste.u('d2'), teste.hoje()) $$,
  $$ values ('feita', 'sozinho', null::uuid) $$, 'automática: Feito na hora, pelo TaskBot');
select teste.como('a1');
select is(teste.erro($$ select undo_approval(teste.occ('d2')) $$),
  '{"erro": "acao_nao_permitida", "motivo": "confirmacao_automatica"}'::jsonb,
  'não se desfaz a confirmação automática');

-- "Eu escolho" e pedido de ajuda
select teste.como('91', true);
select throws_ok($$ select start_task(teste.u('d5'), teste.hoje()) $$, 'P0001', 'acao_nao_permitida',
  'Começar o "Eu escolho" sem escolher');
select is((choose_option(teste.u('d5'), teste.hoje(), 1::smallint)).title, 'Desenhar uma invenção',
  'a escolha copia o título da opção');
select is((choose_option(teste.u('d5'), teste.hoje(), 2::smallint)).title, 'Ajudar no jantar', 'Escolher outra troca');
select start_task(teste.u('d5'), teste.hoje());
select throws_ok($$ select choose_option(teste.u('d5'), teste.hoje(), 0::smallint) $$, 'P0001', 'status_invalido',
  'depois de Começar, a escolha não muda');
select is((request_help_with_elapsed(teste.u('d5'), teste.hoje(), 1, 42)).status::text, 'pausada', 'pedir ajuda em andamento pausa');
select is((select elapsed_seconds from task_completions where id = teste.occ('d5')), 42, 'pedido de ajuda guarda o tempo');
select request_help(teste.u('d5'), teste.hoje(), 1);
select request_help();
select request_help();
reset role;
-- Um alerta de outra família não participa da contagem desta criança.
insert into alerts (family_id, child_id, kind, ref_id)
values (teste.u('0b'), teste.u('c3'), 'ajuda', teste.u('e1')::text);
select is((select count(*)::integer from alerts
           where kind = 'ajuda' and family_id = teste.u('0a') and child_id = teste.u('c1')
             and ref_id = teste.occ('d5')::text and read_at is null), 1,
  'pedir ajuda várias vezes: um alerta aberto para a ocorrência (C15)');
select is((select count(*)::integer from alerts
           where kind = 'ajuda' and family_id = teste.u('0a') and child_id = teste.u('c1')
             and ref_id = teste.u('c1')::text and read_at is null), 1,
  'pedir ajuda várias vezes: um alerta geral aberto para a criança (C15)');
update alerts set read_at = now() where kind = 'ajuda' and ref_id = teste.u('c1')::text;
select teste.como('91', true);
select request_help();
select resume_task(teste.occ('d5'));
select is((submit_task(teste.u('d5'), teste.hoje())).help_requested, true, 'a marca de ajuda fica na ocorrência');
reset role;
select is((select count(*)::integer from alerts where kind = 'ajuda' and ref_id = teste.u('c1')::text), 2,
  'depois de lido, um novo pedido gera outro alerta (C15)');
select is((select count(*)::integer from activity_log where action in ('escolher', 'pedir_ajuda', 'terminar')
             and actor_child_id = teste.u('c1')), 8,
  'o histórico guarda escolher, pedir ajuda e terminar, pela Lia');

-- Ordem livre (A03)
select teste.como('91', true);
select is((reorder_day(teste.hoje(), 'tarde', array[teste.u('dc'), teste.u('db')])).task_ids,
  array[teste.u('dc'), teste.u('db')], 'trocar a ordem das tarefas com ordem livre');
select is(teste.erro($$ select reorder_day(teste.hoje(), 'tarde', array[teste.u('dc'), teste.u('d7')]) $$),
  '{"erro": "dados_invalidos", "campos": ["task_order"]}'::jsonb, 'só entre as tarefas com ordem livre');
select is(teste.erro($$ select reorder_day(teste.hoje() + 1, 'tarde', array[teste.u('dc'), teste.u('db')]) $$),
  '{"erro": "acao_nao_permitida", "motivo": "fora_do_dia"}'::jsonb, 'só no dia de hoje');

-- Sair e continuar (T02 e T04), revisar juntos e aprovação em lote
select teste.como('92', true);
select start_task(teste.u('d3'), teste.hoje());
select is((pause_task(teste.occ('d3'), 42)).elapsed_seconds, 42, 'sair da tarefa pausa e guarda o tempo do relógio');
select throws_ok($$ select submit_task(teste.u('d3'), teste.hoje()) $$, 'P0001', 'status_invalido',
  'Terminei numa pausada: primeiro Continuar');
select is((resume_task(teste.occ('d3'))).status::text, 'em_andamento', 'Continuar volta a Em andamento');
select submit_task(teste.u('d3'), teste.hoje());
select teste.como('a1');
select is((review_completion(teste.occ('d3'))).status::text, 'em_revisao', 'Revisar juntos');
select teste.como('a2');
select is(teste.erro($$ select approve_completion(teste.occ('d3'), 'sozinho') $$) - 'em',
  '{"erro": "status_invalido", "por": "Ana", "estado": "em_revisao"}'::jsonb,
  'Caio aprova depois do Revisar juntos de Ana (C04, E4)');
select teste.como('92', true);
select resume_task(teste.occ('d3'));
select is((submit_task(teste.u('d3'), teste.hoje())).status::text, 'aguardando', 'depois da revisão, envia de novo');

reset role;
insert into task_completions (family_id, task_id, child_id, date, status)
values (teste.u('0b'), teste.u('d4'), teste.u('c3'), teste.hoje(), 'aguardando');
select teste.como('a1');
select throws_ok(
  $$ select approve_in_batch(array[teste.occ('d3'), teste.occ('d4')], 'sozinho') $$, 'P0001', 'fora_da_familia',
  'um item de outra família desfaz o lote inteiro (C05)');
select is((select status::text from task_completions where id = teste.occ('d3')), 'aguardando', 'e nada foi aprovado');
select is(
  (select jsonb_build_object(
     'aprovadas', (select jsonb_agg(jsonb_build_object('autonomia', a ->> 'autonomy', 'por', a ->> 'approved_by')
                                    order by a ->> 'autonomy')
                     from jsonb_array_elements(r -> 'aprovadas') a),
     'ja_decididas', (select jsonb_agg(d - 'em' - 'id') from jsonb_array_elements(r -> 'ja_decididas') d))
     from approve_in_batch(array[teste.occ('d3'), teste.occ('d5'), teste.occ('d1')], 'sozinho') r),
  jsonb_build_object(
    'aprovadas', jsonb_build_array(
      jsonb_build_object('autonomia', 'com_ajuda', 'por', teste.u('a1')),
      jsonb_build_object('autonomia', 'sozinho', 'por', teste.u('a1'))),
    'ja_decididas', jsonb_build_array(jsonb_build_object('por', 'Caio', 'estado', 'feita'))),
  'lote: aprova os aguardando, com ajuda onde pediu, e devolve o já decidido por Caio (C05)');
reset role;
select ok((select count(*) from achievements where child_id = teste.u('c1') and key = 'rara:adesivo_estrela') = 1,
  'Adesivo estrela: pediu ajuda e terminou');

-- ---------------------------------------------------------------------------
-- Adiar, "Hoje não", virada do dia (E5, E6 e C13)
-- ---------------------------------------------------------------------------

select teste.como('a1');
select is((postpone_occurrence(teste.u('d6'), teste.hoje(), teste.hoje() + 1)).new_date, teste.hoje() + 1, 'Adiar');
select is((postpone_occurrence(teste.u('d6'), teste.hoje(), teste.hoje() + 1)).kind::text, 'adiada',
  'adiar de novo para a mesma data não muda nada');
select is(teste.erro($$ select postpone_occurrence(teste.u('d7'), teste.hoje(), teste.hoje() + 1) $$),
  '{"erro": "acao_nao_permitida", "motivo": "ja_acontece"}'::jsonb,
  'não se adia para um dia em que a tarefa já acontece (E5)');
select is(teste.erro($$ select postpone_occurrence(teste.u('d8'), teste.hoje() - 1, teste.hoje() + 1) $$),
  '{"erro": "acao_nao_permitida", "motivo": "dia_passou"}'::jsonb, 'não se mexe num dia que já passou');
select throws_ok($$ select cancel_occurrence(teste.u('d1'), teste.hoje()) $$, 'P0001', 'status_invalido',
  '"Hoje não" depois que a criança enviou');
select is((cancel_occurrence(teste.u('d7'), teste.hoje())).kind::text, 'cancelada', 'Hoje não');
select is(save_exception_if_absent(teste.u('d7'), teste.hoje(), null), false, 'inserção condicional preserva exceção');
select restore_occurrence(teste.u('d7'), teste.hoje());
select is(save_exception_if_absent(teste.u('d7'), teste.hoje(), null), true, 'ocorrência restaurada aceita nova exceção');
select is(save_exception_if_absent(teste.u('d7'), teste.hoje(), null), false, 'repetir inserção condicional preserva exceção');
select teste.como('91', true);
select is(teste.erro($$ select submit_task(teste.u('d6'), teste.hoje()) $$),
  '{"erro": "acao_nao_permitida", "motivo": "fora_do_dia"}'::jsonb, 'a adiada sai do dia de hoje');
select is(teste.erro($$ select submit_task(teste.u('d7'), teste.hoje()) $$),
  '{"erro": "acao_nao_permitida", "motivo": "fora_do_dia"}'::jsonb,
  'terminar depois do "Hoje não": vale o primeiro (C13)');

-- Virada: começou ontem e termina hoje; a de ontem fechada não volta
reset role;
insert into task_completions (family_id, task_id, child_id, date, status)
values (teste.u('0a'), teste.u('d8'), teste.u('c1'), teste.hoje() - 1, 'em_andamento'),
       (teste.u('0a'), teste.u('d9'), teste.u('c1'), teste.hoje() - 1, 'pausada');
select teste.como('91', true);
select is((submit_task(teste.u('d8'), teste.hoje() - 1)).status::text, 'aguardando',
  'a ocorrência Em andamento na virada pode ser enviada (E6)');
select throws_ok($$ select resume_task(teste.occ('d9', teste.hoje() - 1)) $$, 'P0001', 'acao_nao_permitida',
  'a de ontem pausada não volta (E6)');

-- ---------------------------------------------------------------------------
-- Edição com trava otimista, corte e arquivamento (C14, E1)
-- ---------------------------------------------------------------------------

select teste.como('a2');
select results_eq(
  $$ select starts_on, time, version from update_task(teste.u('d1'), 1, '{"time": "20:00"}') $$,
  $$ values (teste.hoje() + 1, '20:00'::time, 1) $$,
  'a de hoje já foi feita: a versão nova começa amanhã (E1, variante)');
reset role;
select results_eq(
  $$ select ends_on, time, version from tasks where id = teste.u('d1') $$,
  $$ values (teste.hoje(), '19:30'::time, 2) $$, 'a versão antiga termina hoje e não muda mais');
select teste.como('a1');
select is(teste.erro($$ select update_task(teste.u('d1'), 1, '{"title": "Mochila"}') $$) - 'em',
  '{"erro": "conflito_de_versao", "por": "Caio", "versao": 2}'::jsonb,
  'Ana salva depois de Caio: conflito_de_versao, por Caio (C14)');
select results_eq(
  $$ select starts_on, version from update_task(teste.u('d9'), 1, '{"title": "Arrumar a cama sozinha"}') $$,
  $$ values (teste.hoje(), 1) $$, 'a de hoje sem registro: o corte é hoje (E1)');
select is(save_today_exception_if_absent((select id from tasks where series_id = teste.u('d9') and ends_on is null),
                       teste.hoje(), 1, '{"title": "Arrumar a cama hoje", "pieces": 2}'), true,
  'a alteração de hoje é inserida uma vez');
select is(save_today_exception_if_absent((select id from tasks where series_id = teste.u('d9') and ends_on is null),
                       teste.hoje(), 1, '{"title": "Outra mudança"}'), false,
  'uma segunda alteração não sobrescreve a primeira');
select throws_ok($$ select save_today_exception_if_absent((select id from tasks where series_id = teste.u('d9') and ends_on is null),
                       teste.hoje(), 99, '{"title": "Outra mudança"}') $$, 'P0001', 'conflito_de_versao',
  'uma versão desatualizada não altera a ocorrência');
select is((select title from tasks where series_id = teste.u('d9') and ends_on is null),
  'Arrumar a cama sozinha', '"Só hoje" não muda a tarefa (A09)');
select is(teste.erro($$ select update_task(teste.u('d2'), 1, '{"title": "Escovar bem"}', 'so_hoje') $$),
  '{"erro": "acao_nao_permitida", "motivo": "crianca_ja_mexeu"}'::jsonb, '"Só hoje" depois que a criança mexeu');
select teste.como('91', true);
select results_eq(
  $$ select title, pieces from start_task((select id from tasks where series_id = teste.u('d9') and ends_on is null), teste.hoje()) $$,
  $$ values ('Arrumar a cama hoje', 2) $$, 'a ocorrência de hoje copia o "Só hoje"');
select teste.como('a1');
select results_eq(
  $$ select id, version from update_task(teste.u('da'), 1, '{"pieces": 4}') $$,
  $$ values (teste.u('da'), 2) $$, 'não acontece hoje e começa no corte: muda na própria versão');
select is(teste.erro($$ select update_task(teste.u('d2'), 1, '{"pieces": 11, "time": "20:00", "id": "x"}') $$),
  '{"erro": "dados_invalidos", "campos": ["id"]}'::jsonb, 'campo que não se edita: dados_invalidos');
select is(teste.erro($$ select update_task(teste.u('d2'), 1, '{"pieces": 11, "time": "20:00"}') $$),
  '{"erro": "dados_invalidos", "campos": ["pieces", "time"]}'::jsonb,
  'peças de 1 a 10 e horário dentro do período');
select throws_ok($$ select update_task(teste.u('d2'), 1, jsonb_build_object('child_id', teste.u('c3'))) $$,
  'P0001', 'fora_da_familia', 'a tarefa não vai para a criança de outra família');
select is((archive_task(teste.u('d7'), 1)).ends_on, teste.hoje(), 'arquivar: a de hoje já tem exceção, corte amanhã');
select is((archive_task(teste.u('d7'), 1)).version, 2, 'arquivar de novo devolve o estado');
select teste.como('b1');
select throws_ok($$ select archive_task(teste.u('d2'), 1) $$, 'P0001', 'fora_da_familia',
  'responsável de outra família não arquiva');

-- ---------------------------------------------------------------------------
-- Bônus de constância e conquistas (C06 em sequência, G7)
-- ---------------------------------------------------------------------------

-- Seis dias da semana passada com a cama Aguardando confirmação
reset role;
insert into task_completions (family_id, task_id, child_id, date, status)
select teste.u('0a'), teste.u('d9'), teste.u('c1'), private.monday(teste.hoje()) - 7 + n, 'aguardando'
  from generate_series(0, 5) n;
create function teste.cama(n integer) returns uuid language sql stable security definer as
$$ select teste.occ('d9', private.monday(teste.hoje()) - 7 + n) $$;

select teste.como('a1');
select approve_completion(teste.cama(n), 'sozinho') from generate_series(0, 3) n;
reset role;
select is((select count(*)::integer from piece_ledger where family_id = teste.u('0a') and kind = 'bonus'), 0, '4 dias: sem bônus');
select teste.como('a1');
select approve_completion(teste.cama(4), 'sozinho');
select approve_completion(teste.cama(5), 'sozinho');
reset role;
select results_eq(
  $$ select amount, ref_id, seq, created_by from piece_ledger where family_id = teste.u('0a') and kind = 'bonus' $$,
  $$ values (5, teste.u('c1')::text || ':' || (private.monday(teste.hoje()) - 7)::text, 1, null::uuid) $$,
  'o 5º dia dá +5, do TaskBot, uma vez por semana (G7)');
select teste.como('a1');
select undo_approval(teste.cama(5));
reset role;
select is((select count(*)::integer from piece_ledger where family_id = teste.u('0a') and ref_id like '%:%' and kind = 'estorno'), 0,
  'desfazer o 6º dia: a semana ainda tem 5, e o bônus fica');
select teste.como('a1');
select undo_approval(teste.cama(4));
reset role;
select results_eq(
  $$ select amount, seq, created_by from piece_ledger where family_id = teste.u('0a') and kind = 'estorno' and ref_id like '%:%' $$,
  $$ values (-5, 1, teste.u('a1')) $$, 'a semana cai para 4 dias: estorno do bônus');
select teste.como('a1');
select approve_completion(teste.cama(4), 'sozinho');
reset role;
select is((select max(seq) from piece_ledger where family_id = teste.u('0a') and kind = 'bonus'), 2, 'de volta a 5 dias: o bônus volta, com seq 2');
select is(
  (select array_agg(key order by key) from achievements where child_id = teste.u('c1') and key like 'nivel:%'),
  array['nivel:organizacao:2'], 'Organização passou de 100 pontos: patente do Nv 2');
select ok(exists (select 1 from achievements where child_id = teste.u('c1') and key = 'rara:antena_dourada'),
  'Antena dourada: 7 dias com tarefa por conta própria (a escova de hoje e 6 dias da cama)');

select teste.como('91', true);
select is((select count(*)::integer from mark_achievement_seen(array['rara:adesivo_estrela'])), 1, 'a celebração vista');
select is((select count(*)::integer from mark_achievement_seen(array['rara:adesivo_estrela'])), 0,
  'e não aparece de novo');

-- ---------------------------------------------------------------------------
-- Trocas (C09 a C12, G5, G8 e G9)
-- ---------------------------------------------------------------------------

-- Saldo da Lia aqui: 12 iniciais + mochila 3 + escova 1 + "Eu escolho" 3 + cama 6 dias
-- (um desfeito) + bônus 5 = 29
reset role;
select is(teste.saldo('c1'), 29, 'o saldo é a soma do extrato');
select teste.como('91', true);
select is((request_redemption(teste.u('f1'))).status::text, 'aguardando', 'pedir troca');
select is((request_redemption(teste.u('f1'))).id, teste.pedido('f1'), 'pedir de novo devolve o mesmo pedido (C09)');
select is(teste.saldo('c1'), 19, 'o pedido reserva as peças');
select is(teste.erro($$ select request_redemption(teste.u('f2')) $$),
  '{"erro": "saldo_insuficiente", "faltam": 16, "disponivel": 19}'::jsonb,
  'sem saldo para a segunda troca: saldo_insuficiente com quanto falta (C10, G8)');
select throws_ok($$ select request_redemption(teste.u('f3')) $$, 'P0001', 'nao_encontrado',
  'experiência de outra família');

-- G5: com 15 peças reservadas, sobram 4, e desfazer a cama tiraria 1 + o bônus de 5
select request_redemption(teste.u('f4'));
select teste.como('a1');
select is(teste.erro($$ select undo_approval(teste.cama(4)) $$),
  '{"erro": "acao_nao_permitida", "motivo": "pecas_reservadas"}'::jsonb, 'desfazer com as peças reservadas (G5)');
select teste.como('91', true);
select is((cancel_redemption(teste.pedido('f4'))).status::text, 'cancelada', 'a criança cancela o pedido');
select is((cancel_redemption(teste.pedido('f4'))).status::text, 'cancelada', 'cancelar de novo devolve o estado');

select teste.como('a1');
select is((decide_redemption(teste.pedido('f1'), true, teste.hoje() + 2)).status::text, 'combinada',
  'combinar e aprovar');
select is((decide_redemption(teste.pedido('f1'), true, teste.hoje() + 2)).status::text, 'combinada',
  'aprovar de novo devolve o estado (C11)');
select teste.como('a2');
select is(teste.erro($$ select decide_redemption(teste.pedido('f1'), false) $$) - 'em',
  '{"erro": "status_invalido", "por": "Ana", "estado": "combinada"}'::jsonb,
  'Caio recusa depois de Ana aprovar: status_invalido (G9)');
reset role;
select is((select count(*)::integer from piece_ledger where family_id = teste.u('0a') and kind = 'troca'), 1, 'um débito (C11)');
select teste.como('a2');
select is((reschedule_redemption(teste.pedido('f1'), teste.hoje() + 3)).scheduled_for, teste.hoje() + 3,
  'Caio muda o dia combinado');
select is((reschedule_redemption(teste.pedido('f1'), null)).status::text, 'combinada',
  'tirar o dia não muda o estado');
reset role;
select is((select count(*)::integer from piece_ledger where family_id = teste.u('0a') and kind = 'troca'), 1, 'mudar o dia não debita de novo');
select is(teste.saldo('c1'), 19, 'o débito substitui a reserva');

select teste.como('b1');
select throws_ok($$ select complete_redemption(teste.pedido('f1')) $$, 'P0001', 'fora_da_familia',
  'Bia não realiza a troca da família Souza');

-- Selo de família: Theo troca "Cozinhar juntos"
select teste.como('92', true);
select request_redemption(teste.u('f2'));
select teste.como('a1');
select decide_redemption(teste.pedido('f2'), true);
select is((complete_redemption(teste.pedido('f2'))).status::text, 'realizada', 'marcar como realizada');
select is((complete_redemption(teste.pedido('f2'))).status::text, 'realizada',
  'marcar de novo devolve o estado (C12)');
reset role;
select is((select count(*)::integer from achievements where key = 'selo:' || teste.u('f2')), 2,
  'o selo vai para cada criança da família, uma vez (C12)');

-- ---------------------------------------------------------------------------
-- Convites (P14), família e vínculo vencido (P11)
-- ---------------------------------------------------------------------------

select teste.como('a1');
select is((create_invite('Dani@Exemplo.test')).email, 'dani@exemplo.test', 'Ana convida a Dani');
select throws_ok($$ select create_family('Outra', 'Ana') $$, 'P0001', 'acao_nao_permitida',
  'quem já tem família não cria outra');
select teste.como('a4');
select is(teste.erro($$ select accept_invite(teste.codigo('dani@exemplo.test'), 'Edu') $$),
  '{"erro": "convite_invalido", "motivo": "outro_email"}'::jsonb, 'convite aberto com outro e-mail (P14)');
reset role;
update guardian_invites set expires_at = now() - interval '1 minute' where email = 'dani@exemplo.test';
select teste.como('a3');
select is(teste.erro($$ select accept_invite(teste.codigo('dani@exemplo.test'), 'Dani') $$),
  '{"erro": "convite_invalido", "motivo": "vencido"}'::jsonb, 'convite vencido (P14)');
reset role;
update guardian_invites set expires_at = now() + interval '1 hour' where email = 'dani@exemplo.test';
select teste.como('a3');
select is(accept_invite(lower(teste.codigo('dani@exemplo.test')), 'Dani'), teste.u('0a'),
  'Dani entra na família com o código');
select is((select count(*)::integer from guardians), 3, 'e lê os responsáveis da família');
select teste.como('a1');
select is(teste.erro($$ select revoke_invite((select id from guardian_invites where email = 'dani@exemplo.test')) $$),
  '{"erro": "acao_nao_permitida", "motivo": "usado"}'::jsonb, 'convite usado não se revoga');

reset role;
update child_sessions set expires_at = now() - interval '1 second' where auth_uid = teste.u('91');
select teste.como('91', true);
select is((select count(*)::integer from tasks), 0, 'vínculo vencido: a sessão volta a não ler nada (P11)');

-- ---------------------------------------------------------------------------
-- Limpeza dos anônimos (P15)
-- ---------------------------------------------------------------------------

reset role;
insert into auth.users (id, is_anonymous, created_at) values
  (teste.u('94'), true, now() - interval '8 days'),
  (teste.u('95'), true, now() - interval '8 days');
insert into child_sessions (auth_uid, family_id, child_id, expires_at)
values (teste.u('95'), teste.u('0a'), teste.u('c2'), now() + interval '1 hour');
select is(private.delete_stale_anonymous_users(), 1, 'a limpeza apaga um anônimo');
select results_eq(
  $$ select id from auth.users where id in (teste.u('94'), teste.u('95')) $$, $$ values (teste.u('95')) $$,
  'sai o antigo sem vínculo; fica o que tem vínculo válido (P15)');

select * from finish();
rollback;
