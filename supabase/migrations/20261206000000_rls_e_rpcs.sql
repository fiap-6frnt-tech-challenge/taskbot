-- TaskBot · S1-02: papéis, políticas por papel, acesso da criança e RPCs atômicas
--
-- As decisões estão no ADR-003 (acesso e permissões) e no ADR-004 (consistência). Esta
-- migração troca as políticas "acesso total da família" por políticas que declaram o
-- papel, cria o acesso da criança por PIN e as RPCs do catálogo do ADR-004.
--
-- Padrão de toda RPC:
--   - security definer, com search_path fixo, e o papel conferido na primeira linha;
--   - filtra pela família ou pela criança da sessão (security definer ignora a RLS);
--   - trava a linha da criança antes de ler o estado (uma fila por criança);
--   - guarda de status: repetir a mesma ação devolve o estado atual, e a ação que o
--     estado não permite responde status_invalido com quem fez, quando e o estado;
--   - erros com código estável: raise '<codigo>' (P0001) e o JSON no detail.
--
-- Depois desta migração, o adaptador atual (que grava direto nas tabelas) deixa de
-- conseguir aprovar, trocar e editar contra o Supabase. O adaptador v2 (S1-03) chama
-- estas RPCs. O modo demonstração não usa o banco e continua igual.

-- ---------------------------------------------------------------------------
-- 1. Funções de papel (usadas nas políticas)
-- ---------------------------------------------------------------------------

create or replace function public.is_guardian()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.guardians g where g.id = (select auth.uid()))
$$;

-- O vínculo vale até expires_at. Vencido, a sessão anônima volta a não ler nada.
create or replace function public.current_child_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.child_id from public.child_sessions s
   where s.auth_uid = (select auth.uid()) and s.expires_at > now()
$$;

-- Família do responsável ou da criança da sessão
create or replace function public.current_family_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select g.family_id from public.guardians g where g.id = (select auth.uid())),
    (select s.family_id from public.child_sessions s
      where s.auth_uid = (select auth.uid()) and s.expires_at > now())
  )
$$;

-- ---------------------------------------------------------------------------
-- 2. Funções internas das RPCs (schema private, fora da API)
-- ---------------------------------------------------------------------------

-- Erro com código estável. O adaptador lê o código em error.message e o JSON em
-- error.details (ADR-004, regra 11).
create function private.fail(code text, detail jsonb default '{}'::jsonb)
returns void
language plpgsql
set search_path = ''
as $$
begin
  raise exception '%', code using errcode = 'P0001', detail = coalesce(detail, '{}'::jsonb)::text;
end $$;

-- Papel na primeira linha de cada RPC. Devolve a família do responsável.
create function private.require_guardian()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  fam uuid;
begin
  if (select auth.uid()) is null then
    perform private.fail('sem_sessao');
  end if;
  select g.family_id into fam from public.guardians g where g.id = (select auth.uid());
  if fam is null then
    perform private.fail('so_responsavel');
  end if;
  return fam;
end $$;

-- Devolve a criança vinculada à sessão
create function private.require_child()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  kid uuid;
begin
  if (select auth.uid()) is null then
    perform private.fail('sem_sessao');
  end if;
  kid := public.current_child_id();
  if kid is null then
    perform private.fail('so_crianca');
  end if;
  return kid;
end $$;

-- Sessão anônima ou de criança não cria família nem aceita convite (ADR-003, regra 2)
create function private.require_account()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    perform private.fail('sem_sessao');
  end if;
  if coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) or public.current_child_id() is not null then
    perform private.fail('so_responsavel');
  end if;
  if public.is_guardian() then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'ja_tem_familia'));
  end if;
end $$;

-- Uma fila por criança (ADR-004, regra 5). Várias crianças: em ordem de id.
create function private.lock_children(ids uuid[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.children c where c.id = any(ids) order by c.id for update;
end $$;

-- Segunda-feira da semana (a semana vai de segunda a domingo)
create function private.monday(d date)
returns date
language sql
immutable
set search_path = ''
as $$
  select d - (extract(isodow from d)::integer - 1)
$$;

-- Data em texto (AAAA-MM-DD) ou vazio, sem erro
create function private.try_date(s text)
returns date
language plpgsql
immutable
set search_path = ''
as $$
begin
  if s !~ '^\d{4}-\d{2}-\d{2}$' then
    return null;
  end if;
  return s::date;
exception when others then
  return null;
end $$;

-- O valor, se for uma lista; senão, a lista vazia (para percorrer sem erro)
create function private.json_list(j jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select case when jsonb_typeof(j) = 'array' then j else '[]'::jsonb end
$$;

-- "Hoje" no fuso da família, nunca current_date (ADR-004, regra 10)
create function private.family_today(fam uuid)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone f.timezone)::date from public.families f where f.id = fam
$$;

-- A versão da tarefa acontece na data? Vigência e recorrência (domingo = 0, como no domínio).
create function private.occurs_on(t public.tasks, d date)
returns boolean
language sql
stable
set search_path = ''
as $$
  select d >= t.starts_on
     and (t.ends_on is null or d <= t.ends_on)
     and case t.recurrence ->> 'kind'
           when 'uma_vez' then (t.recurrence ->> 'date')::date = d
           when 'diaria' then true
           when 'semanal' then (t.recurrence -> 'weekdays') @> jsonb_build_array(extract(dow from d)::integer)
           else false
         end
$$;

-- Data efetiva da ocorrência (task, data prevista): a nova data, se foi adiada. Vazia
-- quando a ocorrência não existe: cancelada ("Hoje não"), fora da recorrência ou
-- adiada para depois do arquivamento da tarefa.
create function private.effective_day(
  t public.tasks, d date,
  out day date, out kind public.exception_kind, out changes jsonb, out exception_id uuid
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  e public.occurrence_exceptions;
begin
  select * into e from public.occurrence_exceptions x where x.task_id = t.id and x.date = d;
  kind := e.kind;
  changes := e.changes;
  exception_id := e.id;
  if e.kind = 'cancelada' or not private.occurs_on(t, d) then
    day := null;
  elsif e.kind = 'adiada' then
    day := case when t.archived_at is not null and e.new_date > t.ends_on then null else e.new_date end;
  else
    day := d;
  end if;
end $$;

-- Data efetiva de uma ocorrência gravada
create function private.occurrence_day(o public.task_completions)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select e.new_date from public.occurrence_exceptions e
      where e.task_id = o.task_id and e.date = o.date and e.kind = 'adiada'),
    o.date)
$$;

-- Dias com tarefa feita (pela data efetiva), com ou sem o filtro de autonomia
create function private.done_days(kid uuid, only_alone boolean default false)
returns table (day date)
language sql
stable
security definer
set search_path = ''
as $$
  select distinct coalesce(e.new_date, o.date)
    from public.task_completions o
    left join public.occurrence_exceptions e
      on e.task_id = o.task_id and e.date = o.date and e.kind = 'adiada'
   where o.child_id = kid
     and o.status = 'feita'
     and (not only_alone or o.autonomy = 'sozinho')
$$;

-- Pontos por autonomia (ADR-002): 25, 12 e 6
create function private.xp_for(level public.autonomy)
returns smallint
language sql
immutable
set search_path = ''
as $$
  select case level when 'sozinho' then 25 when 'com_lembrete' then 12 else 6 end::smallint
$$;

-- "Quem fez o quê": o ator da sessão (responsável ou criança). Vazio é o TaskBot.
create function private.log(
  fam uuid, kid uuid, action text, entity text, entity_id uuid, data jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.activity_log (family_id, child_id, actor_guardian_id, actor_child_id, action, entity, entity_id, data)
  select fam, kid, g.id, case when g.id is null then public.current_child_id() end, action, entity, entity_id, data
    from (select (select x.id from public.guardians x where x.id = (select auth.uid())) as id) g
$$;

-- Última ação registrada num item: quem fez e quando
create function private.last_action(entity text, entity_id uuid)
returns table (action text, actor_guardian_id uuid, actor_child_id uuid, por text, em timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select l.action, l.actor_guardian_id, l.actor_child_id, coalesce(g.name, c.name, 'TaskBot'), l.created_at
    from public.activity_log l
    left join public.guardians g on g.id = l.actor_guardian_id
    left join public.children c on c.id = l.actor_child_id
   where l.entity = last_action.entity and l.entity_id = last_action.entity_id
   order by l.id desc
   limit 1
$$;

-- A mesma ação, pelo mesmo ator, foi a última feita no item? (repetir devolve o estado)
create function private.repeated(entity text, entity_id uuid, action text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.last_action(entity, entity_id) a
     where a.action = repeated.action
       and (a.actor_guardian_id = (select auth.uid()) or a.actor_child_id = public.current_child_id())
  )
$$;

-- status_invalido com quem fez a outra ação, quando e o estado atual:
-- "Já aprovada por Ana às 18h02" (ADR-004, regra 3)
create function private.fail_status(ent text, ent_id uuid, current_status text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  who text;
  at timestamptz;
begin
  select a.por, a.em into who, at from private.last_action(ent, ent_id) a;
  perform private.fail('status_invalido', jsonb_build_object('por', who, 'em', at, 'estado', current_status));
end $$;

-- ---------------------------------------------------------------------------
-- 3. Extrato, bônus e conquistas (ADR-002)
-- ---------------------------------------------------------------------------

-- Bônus de constância: +5 peças com tarefa feita em 5 dias da semana (segunda a
-- domingo, pela data efetiva), uma vez por semana. Recalculado no Desfazer.
-- ref_id = '<criança>:<segunda-feira>'; seq = quantas vezes o bônus da semana foi dado.
create function private.settle_bonus(kid uuid, monday date, actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ref text := kid::text || ':' || monday::text;
  fam uuid;
  given integer;
  reversed integer;
  days integer;
begin
  select c.family_id into fam from public.children c where c.id = kid;
  select count(*) filter (where l.kind = 'bonus'), count(*) filter (where l.kind = 'estorno')
    into given, reversed
    from public.piece_ledger l
   where l.ref_id = ref and l.kind in ('bonus', 'estorno');
  select count(*) into days
    from private.done_days(kid) d
   where d.day between monday and monday + 6;

  if days >= 5 and given = reversed then
    insert into public.piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_by)
    values (fam, kid, 5, 'bonus', ref, given + 1, null)
    on conflict (kind, ref_id, seq) do nothing;
  elsif days < 5 and given > reversed then
    insert into public.piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_by)
    values (fam, kid, -5, 'estorno', ref, given, actor)
    on conflict (kind, ref_id, seq) do nothing;
  end if;
end $$;

-- Conquistas pelo estado atual. Uma vez por criança, e nunca se perdem.
create function private.award_achievements(kid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fam uuid;
begin
  select c.family_id into fam from public.children c where c.id = kid;

  -- Patentes: a peça chega ao Nv 2, 3 ou 4 (100 pontos por nível)
  insert into public.achievements (family_id, child_id, key)
  select fam, kid, 'nivel:' || x.skill || ':' || n
    from (select o.skill, sum(o.xp) as xp
            from public.task_completions o
           where o.child_id = kid and o.status = 'feita'
           group by o.skill) x
   cross join generate_series(2, 4) n
   where x.xp >= (n - 1) * 100
  on conflict (child_id, key) do nothing;

  -- Óculos aurora: a primeira peça no Nv 4
  insert into public.achievements (family_id, child_id, key)
  select fam, kid, 'rara:oculos_aurora'
   where exists (select 1 from public.achievements a where a.child_id = kid and a.key like 'nivel:%:4')
  on conflict (child_id, key) do nothing;

  -- Adesivo estrela: pediu ajuda e terminou a tarefa
  insert into public.achievements (family_id, child_id, key)
  select fam, kid, 'rara:adesivo_estrela'
   where exists (select 1 from public.task_completions o
                  where o.child_id = kid and o.status = 'feita' and o.help_requested)
  on conflict (child_id, key) do nothing;

  -- Antena dourada: 7 dias, seguidos ou não, com tarefa feita por conta própria
  insert into public.achievements (family_id, child_id, key)
  select fam, kid, 'rara:antena_dourada'
   where (select count(*) from private.done_days(kid, true)) >= 7
  on conflict (child_id, key) do nothing;
end $$;

-- A ocorrência fica Feito: aprovação do responsável ou Terminei na automática (actor
-- vazio). Credita as peças, os pontos, o bônus e as conquistas na mesma transação.
-- Quem chama já travou a criança e conferiu o estado.
create function private.complete_occurrence(o public.task_completions, level public.autonomy, actor uuid)
returns public.task_completions
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.task_completions x
     set status = 'feita',
         autonomy = level,
         xp = private.xp_for(level),
         approval_seq = x.approval_seq + 1,
         approved_by = actor,
         approved_at = now(),
         submitted_at = coalesce(x.submitted_at, now())
   where x.id = o.id and x.status <> 'feita'
  returning * into o;
  if o.id is null then
    perform private.fail('status_invalido');
  end if;

  if o.pieces > 0 then
    insert into public.piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_by)
    values (o.family_id, o.child_id, o.pieces, 'tarefa', o.id::text, o.approval_seq, actor)
    on conflict (kind, ref_id, seq) do nothing;
  end if;
  perform private.settle_bonus(o.child_id, private.monday(private.occurrence_day(o)), actor);
  perform private.award_achievements(o.child_id);
  return o;
end $$;

-- ---------------------------------------------------------------------------
-- 4. Ocorrências: contexto da criança e cópia no primeiro registro
-- ---------------------------------------------------------------------------

-- Confere a sessão da criança, trava a linha dela e devolve a tarefa, que precisa ser dela
create function private.child_task(task uuid)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  kid uuid := private.require_child();
  t public.tasks;
begin
  perform private.lock_children(array[kid]);
  select * into t from public.tasks x where x.id = task;
  if t.id is null then
    perform private.fail('nao_encontrado');
  end if;
  if t.family_id <> public.current_family_id() then
    perform private.fail('fora_da_familia');
  end if;
  if t.child_id <> kid then
    perform private.fail('nao_encontrado');
  end if;
  return t;
end $$;

-- Primeiro registro da ocorrência: copia título, habilidade e peças, já com o "Só hoje"
-- e com a opção escolhida no "Eu escolho"
create function private.open_occurrence(t public.tasks, d date, changes jsonb, option smallint default null)
returns public.task_completions
language plpgsql
security definer
set search_path = ''
as $$
declare
  o public.task_completions;
begin
  insert into public.task_completions (family_id, task_id, child_id, date, title, skill, pieces, choice)
  values (
    t.family_id, t.id, t.child_id, d,
    coalesce(t.choices -> option ->> 'title', changes ->> 'title', t.title),
    t.skill,
    coalesce((changes ->> 'pieces')::integer, t.pieces),
    option
  )
  on conflict (task_id, date) do nothing
  returning * into o;
  if o.id is null then
    select * into o from public.task_completions x where x.task_id = t.id and x.date = d;
  end if;
  return o;
end $$;

-- Ação da criança só na ocorrência de hoje. Marcar etapa e terminar também valem na
-- que estava Em andamento na virada do dia (ADR-001, E6).
create function private.check_child_day(t public.tasks, day date, status public.completion_status, overnight boolean)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  today date := private.family_today(t.family_id);
begin
  if day is null then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'fora_do_dia'));
  end if;
  if day = today or (overnight and day < today and status = 'em_andamento') then
    return;
  end if;
  perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'fora_do_dia'));
end $$;

-- Etapas da ocorrência (com o "Só hoje", se houver)
create function private.step_count(t public.tasks, changes jsonb)
returns integer
language sql
immutable
set search_path = ''
as $$
  select jsonb_array_length(private.json_list(coalesce(changes -> 'steps', t.steps)))
$$;

-- ---------------------------------------------------------------------------
-- 5. RPCs da criança
-- ---------------------------------------------------------------------------

-- Escolher · Escolher outra (A02): só em A fazer, na ocorrência de hoje
create function public.choose_option(task uuid, day date, option smallint)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  t tasks := private.child_task(task);
  ref record;
  o task_completions;
begin
  if t.choices is null then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'sem_opcoes'));
  end if;
  if option is null or option not between 0 and 2 then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['option']));
  end if;
  select * into ref from private.effective_day(t, day);
  select * into o from task_completions x where x.task_id = t.id and x.date = day;
  perform private.check_child_day(t, ref.day, coalesce(o.status, 'a_fazer'), false);

  if o.id is null then
    o := private.open_occurrence(t, day, ref.changes, option);
  elsif o.choice is not distinct from option then
    return o;
  elsif o.status <> 'a_fazer' then
    perform private.fail_status('task_completions', o.id, o.status::text);
  else
    update task_completions x set choice = option, title = t.choices -> option ->> 'title'
     where x.id = o.id
    returning * into o;
  end if;
  perform private.log(t.family_id, t.child_id, 'escolher', 'task_completions', o.id,
    jsonb_build_object('opcao', option, 'titulo', o.title));
  return o;
end $$;

-- Começar (T01): A fazer → Em andamento, na etapa 1
create function public.start_task(task uuid, day date)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  t tasks := private.child_task(task);
  ref record;
  o task_completions;
begin
  select * into ref from private.effective_day(t, day);
  select * into o from task_completions x where x.task_id = t.id and x.date = day;
  if o.status = 'em_andamento' then
    return o;
  end if;
  perform private.check_child_day(t, ref.day, coalesce(o.status, 'a_fazer'), false);
  if o.id is not null and o.status <> 'a_fazer' then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  if t.choices is not null and o.choice is null then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'escolha_pendente'));
  end if;

  if o.id is null then
    o := private.open_occurrence(t, day, ref.changes);
  end if;
  update task_completions x
     set status = 'em_andamento', step_index = 0, started_at = now()
   where x.id = o.id and x.status = 'a_fazer'
  returning * into o;
  return o;
end $$;

-- Fiz este passo (A01): a chamada leva a etapa que a criança está vendo, então dois
-- toques avançam uma etapa só
create function public.advance_step(occurrence uuid, expected_step integer)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  o task_completions;
  t tasks;
  ref record;
begin
  select * into o from task_completions x where x.id = occurrence;
  if o.id is null then
    perform private.require_child();
    perform private.fail('nao_encontrado');
  end if;
  t := private.child_task(o.task_id);
  select * into o from task_completions x where x.id = occurrence;
  select * into ref from private.effective_day(t, o.date);
  if o.status <> 'em_andamento' then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  perform private.check_child_day(t, ref.day, o.status, true);
  if o.step_index <> expected_step then
    return o;
  end if;
  if expected_step >= private.step_count(t, ref.changes) - 1 then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'ultima_etapa'));
  end if;
  update task_completions x set step_index = x.step_index + 1
   where x.id = o.id
  returning * into o;
  return o;
end $$;

-- Sair da tarefa (T02): Em andamento → Pausada, com o tempo do relógio
create function public.pause_task(occurrence uuid, elapsed integer default 0)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  o task_completions;
begin
  select * into o from task_completions x where x.id = occurrence;
  if o.id is null then
    perform private.require_child();
    perform private.fail('nao_encontrado');
  end if;
  perform private.child_task(o.task_id);
  select * into o from task_completions x where x.id = occurrence;
  if o.status = 'pausada' then
    return o;
  end if;
  if o.status <> 'em_andamento' then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  update task_completions x
     set status = 'pausada', elapsed_seconds = greatest(coalesce(elapsed, x.elapsed_seconds), 0)
   where x.id = o.id
  returning * into o;
  return o;
end $$;

-- Continuar (T04 e T09): Pausada ou Em revisão → Em andamento, na mesma etapa
create function public.resume_task(occurrence uuid)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  o task_completions;
  t tasks;
  ref record;
begin
  select * into o from task_completions x where x.id = occurrence;
  if o.id is null then
    perform private.require_child();
    perform private.fail('nao_encontrado');
  end if;
  t := private.child_task(o.task_id);
  select * into o from task_completions x where x.id = occurrence;
  if o.status = 'em_andamento' then
    return o;
  end if;
  if o.status not in ('pausada', 'em_revisao') then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  select * into ref from private.effective_day(t, o.date);
  perform private.check_child_day(t, ref.day, o.status, false);
  update task_completions x set status = 'em_andamento'
   where x.id = o.id
  returning * into o;
  return o;
end $$;

-- Pedir ajuda (T03, A04 e A05). Sem tarefa, o pedido é geral e só gera o alerta.
-- Um alerta aberto por ocorrência: pedir de novo não cria outro até ele ser lido.
create function public.request_help(task uuid default null, day date default null, step integer default null)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  kid uuid;
  t tasks;
  ref record;
  o task_completions;
  alert_id uuid;
begin
  if task is null then
    kid := private.require_child();
    perform private.lock_children(array[kid]);
    insert into alerts (family_id, child_id, kind, ref_id, data)
    values (public.current_family_id(), kid, 'ajuda', kid::text, '{"geral": true}')
    on conflict (kind, ref_id) where read_at is null do nothing
    returning id into alert_id;
    if alert_id is not null then
      perform private.log(public.current_family_id(), kid, 'pedir_ajuda', 'children', kid, '{"geral": true}');
    end if;
    return null;
  end if;

  t := private.child_task(task);
  select * into ref from private.effective_day(t, day);
  select * into o from task_completions x where x.task_id = t.id and x.date = day;
  if o.status in ('aguardando', 'feita') then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  perform private.check_child_day(t, ref.day, coalesce(o.status, 'a_fazer'), false);

  if o.id is null then
    o := private.open_occurrence(t, day, ref.changes);
  end if;
  update task_completions x
     set help_requested = true,
         status = case when x.status = 'em_andamento' then 'pausada'::completion_status else x.status end
   where x.id = o.id
  returning * into o;

  insert into alerts (family_id, child_id, kind, ref_id, data)
  values (t.family_id, t.child_id, 'ajuda', o.id::text,
          jsonb_build_object('titulo', o.title, 'etapa', step, 'etapas', private.step_count(t, ref.changes)))
  on conflict (kind, ref_id) where read_at is null do nothing
  returning id into alert_id;
  if alert_id is not null then
    perform private.log(t.family_id, t.child_id, 'pedir_ajuda', 'task_completions', o.id,
      jsonb_build_object('etapa', step));
  end if;
  return o;
end $$;

-- Terminei (T05 e T06). "Responsável confirma": Aguardando confirmação, com o alerta.
-- "Automática": Feito na hora, com sozinho (ou com ajuda, se pediu ajuda).
create function public.submit_task(task uuid, day date)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  t tasks := private.child_task(task);
  ref record;
  o task_completions;
  n_steps integer;
begin
  select * into ref from private.effective_day(t, day);
  select * into o from task_completions x where x.task_id = t.id and x.date = day;
  -- Tocar em Terminei de novo devolve o estado atual
  if o.status in ('aguardando', 'feita') then
    return o;
  end if;
  perform private.check_child_day(t, ref.day, coalesce(o.status, 'a_fazer'), true);

  n_steps := private.step_count(t, ref.changes);
  if o.id is null or o.status = 'a_fazer' then
    if n_steps > 0 then
      perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'etapas_pendentes'));
    end if;
    if t.choices is not null and o.choice is null then
      perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'escolha_pendente'));
    end if;
  elsif o.status = 'em_andamento' then
    if n_steps > 0 and o.step_index < n_steps - 1 then
      perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'etapas_pendentes'));
    end if;
  else
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;

  if o.id is null then
    o := private.open_occurrence(t, day, ref.changes);
  end if;

  if t.confirmation = 'automatica' then
    o := private.complete_occurrence(
      o, case when o.help_requested then 'com_ajuda'::autonomy else 'sozinho'::autonomy end, null);
  else
    update task_completions x set status = 'aguardando', submitted_at = now()
     where x.id = o.id
    returning * into o;
    insert into alerts (family_id, child_id, kind, ref_id, data)
    values (t.family_id, t.child_id, 'aguardando', o.id::text, jsonb_build_object('titulo', o.title))
    on conflict (kind, ref_id) where read_at is null do nothing;
  end if;
  perform private.log(t.family_id, t.child_id, 'terminar', 'task_completions', o.id,
    jsonb_build_object('confirmacao', t.confirmation, 'estado', o.status));
  return o;
end $$;

-- Trocar a ordem (A03): hoje, no período, só entre as tarefas com ordem livre
create function public.reorder_day(day date, day_part day_period, task_order uuid[])
returns public.day_orders
language plpgsql
security definer
set search_path = public
as $$
declare
  kid uuid := private.require_child();
  fam uuid := public.current_family_id();
  today date;
  r day_orders;
begin
  perform private.lock_children(array[kid]);
  today := private.family_today(fam);
  if day is distinct from today then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'fora_do_dia'));
  end if;
  if task_order is null or cardinality(task_order) = 0
     or cardinality(task_order) <> (select count(distinct x) from unnest(task_order) x)
     or exists (
       select 1 from unnest(task_order) as u (task_id)
        where not exists (
          select 1 from tasks t
           where t.id = u.task_id and t.child_id = kid and t.free_order and t.period = day_part
             and (
               (private.occurs_on(t, today) and not exists (
                  select 1 from occurrence_exceptions e
                   where e.task_id = t.id and e.date = today and e.kind in ('adiada', 'cancelada')))
               or exists (
                  select 1 from occurrence_exceptions e
                   where e.task_id = t.id and e.kind = 'adiada' and e.new_date = today)
             )
        )
     ) then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['task_order']));
  end if;

  select * into r from day_orders x where x.child_id = kid and x.date = day and x.period = day_part;
  if r.task_ids = task_order then
    return r;
  end if;
  insert into day_orders (family_id, child_id, date, period, task_ids)
  values (fam, kid, day, day_part, task_order)
  on conflict (child_id, date, period) do update set task_ids = excluded.task_ids, updated_at = now()
  returning * into r;
  perform private.log(fam, kid, 'reordenar', 'day_orders', r.id,
    jsonb_build_object('periodo', day_part, 'ordem', task_order));
  return r;
end $$;

-- Pedir troca (R01): reserva o custo. Pedir de novo devolve o mesmo pedido.
create function public.request_redemption(reward uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = public
as $$
declare
  kid uuid := private.require_child();
  fam uuid := public.current_family_id();
  rw rewards;
  rd redemptions;
  avail integer;
begin
  perform private.lock_children(array[kid]);
  select * into rw from rewards x where x.id = reward;
  if rw.id is null or rw.family_id <> fam or rw.archived_at is not null then
    perform private.fail('nao_encontrado');
  end if;

  select * into rd from redemptions x
   where x.child_id = kid and x.reward_id = rw.id and x.status = 'aguardando';
  if rd.id is not null then
    return rd;
  end if;

  -- Depois da trava: a transação que esperou já soma o que a anterior gravou
  select coalesce(b.available, 0) into avail from child_balances b where b.child_id = kid;
  if avail < rw.cost then
    perform private.fail('saldo_insuficiente', jsonb_build_object('faltam', rw.cost - avail, 'disponivel', avail));
  end if;

  insert into redemptions (family_id, reward_id, child_id, cost)
  values (fam, rw.id, kid, rw.cost)
  returning * into rd;
  insert into alerts (family_id, child_id, kind, ref_id, data)
  values (fam, kid, 'troca', rd.id::text, jsonb_build_object('titulo', rw.title, 'custo', rw.cost))
  on conflict (kind, ref_id) where read_at is null do nothing;
  perform private.log(fam, kid, 'pedir_troca', 'redemptions', rd.id,
    jsonb_build_object('titulo', rw.title, 'custo', rw.cost));
  return rd;
end $$;

-- Cancelar pedido (R04): Aguardando → Cancelada, e a reserva sai
create function public.cancel_redemption(redemption uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = public
as $$
declare
  kid uuid := private.require_child();
  rd redemptions;
begin
  perform private.lock_children(array[kid]);
  select * into rd from redemptions x where x.id = redemption;
  if rd.id is null or rd.child_id <> kid then
    perform private.fail(case when rd.family_id <> public.current_family_id() then 'fora_da_familia' else 'nao_encontrado' end);
  end if;
  if rd.status = 'cancelada' and private.repeated('redemptions', rd.id, 'cancelar_troca') then
    return rd;
  end if;
  if rd.status <> 'aguardando' then
    perform private.fail_status('redemptions', rd.id, rd.status::text);
  end if;
  update redemptions x set status = 'cancelada', cancelled_at = now()
   where x.id = rd.id
  returning * into rd;
  perform private.log(rd.family_id, kid, 'cancelar_troca', 'redemptions', rd.id);
  return rd;
end $$;

-- A celebração aparece uma vez: grava que a criança viu
create function public.mark_achievement_seen(keys text[])
returns setof public.achievements
language plpgsql
security definer
set search_path = public
as $$
declare
  kid uuid := private.require_child();
begin
  return query
  with seen as (
    update achievements a set seen_at = now()
     where a.child_id = kid and a.key = any(keys) and a.seen_at is null
    returning a.*
  )
  select * from seen;
end $$;

-- ---------------------------------------------------------------------------
-- 6. RPCs do responsável: fila de confirmação e correções
-- ---------------------------------------------------------------------------

-- Ocorrência da família, com a criança travada e o estado relido depois da trava
create function private.guardian_occurrence(occurrence uuid)
returns public.task_completions
language plpgsql
security definer
set search_path = ''
as $$
declare
  fam uuid := private.require_guardian();
  o public.task_completions;
begin
  select * into o from public.task_completions x where x.id = occurrence;
  if o.id is null then
    perform private.fail('nao_encontrado');
  end if;
  if o.family_id <> fam then
    perform private.fail('fora_da_familia');
  end if;
  perform private.lock_children(array[o.child_id]);
  select * into o from public.task_completions x where x.id = occurrence;
  return o;
end $$;

-- Aprovar uma ocorrência já travada. Devolve vazio quando outro responsável (ou outra
-- autonomia) já decidiu: a RPC de um item responde status_invalido, e o lote devolve o
-- item em ja_decididas.
create function private.approve_locked(o public.task_completions, level public.autonomy)
returns public.task_completions
language plpgsql
security definer
set search_path = ''
as $$
begin
  if o.status = 'aguardando' then
    o := private.complete_occurrence(o, level, (select auth.uid()));
    perform private.log(o.family_id, o.child_id, 'aprovar', 'task_completions', o.id,
      jsonb_build_object('autonomia', level, 'pecas', o.pieces, 'pontos', o.xp));
    return o;
  end if;
  if o.status = 'feita' and o.approved_by = (select auth.uid()) and o.autonomy = level then
    return o;
  end if;
  return null;
end $$;

-- Aprovar (T07)
create function public.approve_completion(occurrence uuid, level autonomy)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  o task_completions := private.guardian_occurrence(occurrence);
  done task_completions;
begin
  if level is null then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['level']));
  end if;
  done := private.approve_locked(o, level);
  if done.id is null then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  return done;
end $$;

-- Aprovar selecionadas: uma transação, com guarda por item (ADR-004, regra 6). Os itens
-- em que a criança pediu ajuda entram como "Com ajuda".
create function public.approve_in_batch(occurrences uuid[], level autonomy)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  fam uuid := private.require_guardian();
  ids uuid[];
  item uuid;
  o task_completions;
  done task_completions;
  a record;
  approved jsonb := '[]'::jsonb;
  decided jsonb := '[]'::jsonb;
begin
  if level is null then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['level']));
  end if;
  select coalesce(array_agg(distinct x), '{}') into ids from unnest(occurrences) x where x is not null;
  if (select count(*) from task_completions x where x.id = any(ids)) <> cardinality(ids) then
    perform private.fail('nao_encontrado');
  end if;
  if exists (select 1 from task_completions x where x.id = any(ids) and x.family_id <> fam) then
    perform private.fail('fora_da_familia');
  end if;
  perform private.lock_children(array(select distinct x.child_id from task_completions x where x.id = any(ids)));

  foreach item in array ids loop
    select * into o from task_completions x where x.id = item;
    done := private.approve_locked(
      o, case when o.help_requested then 'com_ajuda'::autonomy else level end);
    if done.id is null then
      select * into a from private.last_action('task_completions', o.id);
      decided := decided || jsonb_build_object('id', o.id, 'por', a.por, 'em', a.em, 'estado', o.status);
    else
      approved := approved || to_jsonb(done);
    end if;
  end loop;
  return jsonb_build_object('aprovadas', approved, 'ja_decididas', decided);
end $$;

-- Revisar juntos (T08): só em Aguardando confirmação e só no dia da ocorrência
create function public.review_completion(occurrence uuid)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  o task_completions := private.guardian_occurrence(occurrence);
begin
  if o.status = 'em_revisao' and private.repeated('task_completions', o.id, 'revisar') then
    return o;
  end if;
  if o.status <> 'aguardando' then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  if private.occurrence_day(o) <> private.family_today(o.family_id) then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'dia_passou'));
  end if;
  update task_completions x set status = 'em_revisao'
   where x.id = o.id and x.status = 'aguardando'
  returning * into o;
  perform private.log(o.family_id, o.child_id, 'revisar', 'task_completions', o.id);
  return o;
end $$;

-- Desfazer (T10): até 10 minutos, só numa aprovação de responsável, e só se o saldo
-- disponível cobre o estorno (da tarefa e, se a semana cair para 4 dias, do bônus)
create function public.undo_approval(occurrence uuid)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  o task_completions := private.guardian_occurrence(occurrence);
  monday date;
  days integer;
  bonus_back integer := 0;
  avail integer;
  before_level autonomy;
begin
  if o.status = 'aguardando' and private.repeated('task_completions', o.id, 'desfazer') then
    return o;
  end if;
  if o.status <> 'feita' then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  if o.approved_by is null then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'confirmacao_automatica'));
  end if;
  if o.approved_at <= now() - interval '10 minutes' then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'prazo'));
  end if;

  -- Sem esta ocorrência, a semana ainda tem 5 dias com tarefa feita?
  monday := private.monday(private.occurrence_day(o));
  select count(*) into days
    from (select distinct coalesce(e.new_date, x.date) as day
            from task_completions x
            left join occurrence_exceptions e on e.task_id = x.task_id and e.date = x.date and e.kind = 'adiada'
           where x.child_id = o.child_id and x.status = 'feita' and x.id <> o.id) d
   where d.day between monday and monday + 6;
  if days < 5 and (
    select count(*) filter (where l.kind = 'bonus') > count(*) filter (where l.kind = 'estorno')
      from piece_ledger l
     where l.ref_id = o.child_id::text || ':' || monday::text and l.kind in ('bonus', 'estorno')
  ) then
    bonus_back := 5;
  end if;
  select coalesce(b.available, 0) into avail from child_balances b where b.child_id = o.child_id;
  if avail < o.pieces + bonus_back then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'pecas_reservadas'));
  end if;

  if o.pieces > 0 then
    insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_by)
    values (o.family_id, o.child_id, -o.pieces, 'estorno', o.id::text, o.approval_seq, auth.uid())
    on conflict (kind, ref_id, seq) do nothing;
  end if;
  before_level := o.autonomy;
  update task_completions x
     set status = 'aguardando', xp = 0, autonomy = null, approved_by = null, approved_at = null
   where x.id = o.id and x.status = 'feita'
  returning * into o;
  perform private.settle_bonus(o.child_id, monday, auth.uid());
  perform private.log(o.family_id, o.child_id, 'desfazer', 'task_completions', o.id,
    jsonb_build_object('autonomia', before_level, 'pecas', o.pieces));
  return o;
end $$;

-- Corrigir autonomia (A11): a qualquer momento depois de Feito. Os pontos passam a ser
-- o maior valor já creditado e nunca descem.
create function public.correct_autonomy(occurrence uuid, level autonomy)
returns public.task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  o task_completions := private.guardian_occurrence(occurrence);
  before_row task_completions := o;
begin
  if level is null then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['level']));
  end if;
  if o.status <> 'feita' then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
  if o.autonomy = level then
    return o;
  end if;
  update task_completions x
     set autonomy = level, xp = greatest(x.xp, private.xp_for(level))
   where x.id = o.id
  returning * into o;
  perform private.award_achievements(o.child_id);
  perform private.log(o.family_id, o.child_id, 'corrigir_autonomia', 'task_completions', o.id,
    jsonb_build_object(
      'antes', jsonb_build_object('autonomia', before_row.autonomy, 'pontos', before_row.xp),
      'depois', jsonb_build_object('autonomia', o.autonomy, 'pontos', o.xp)));
  return o;
end $$;

-- ---------------------------------------------------------------------------
-- 7. RPCs do responsável: adiar, "Hoje não", editar e arquivar
-- ---------------------------------------------------------------------------

-- Tarefa da família, com a criança dela travada
create function private.guardian_task(task uuid)
returns public.tasks
language plpgsql
security definer
set search_path = ''
as $$
declare
  fam uuid := private.require_guardian();
  t public.tasks;
begin
  select * into t from public.tasks x where x.id = task;
  if t.id is null then
    perform private.fail('nao_encontrado');
  end if;
  if t.family_id <> fam then
    perform private.fail('fora_da_familia');
  end if;
  perform private.lock_children(array[t.child_id]);
  select * into t from public.tasks x where x.id = task;
  return t;
end $$;

-- Exceção numa ocorrência aberta de hoje ou de um dia futuro. Depois que a criança
-- enviou, status_invalido; num dia que já passou, acao_nao_permitida.
create function private.check_open_occurrence(t public.tasks, d date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ref record;
  o public.task_completions;
begin
  select * into ref from private.effective_day(t, d);
  if ref.kind = 'cancelada' then
    perform private.fail_status('occurrence_exceptions', ref.exception_id, 'cancelada');
  end if;
  if ref.day is null then
    perform private.fail('nao_encontrado');
  end if;
  if ref.day < private.family_today(t.family_id) then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'dia_passou'));
  end if;
  select * into o from public.task_completions x where x.task_id = t.id and x.date = d;
  if o.status in ('aguardando', 'feita') then
    perform private.fail_status('task_completions', o.id, o.status::text);
  end if;
end $$;

-- Adiar (T11). A nova data vem depois da prevista e cai num dia em que a série não
-- acontece nem recebe outra ocorrência adiada. Adiar de novo vale a última data.
create function public.postpone_occurrence(task uuid, day date, new_day date)
returns public.occurrence_exceptions
language plpgsql
security definer
set search_path = public
as $$
declare
  t tasks := private.guardian_task(task);
  ref record;
  e occurrence_exceptions;
begin
  select * into ref from private.effective_day(t, day);
  if ref.kind = 'adiada' and ref.day = new_day then
    select * into e from occurrence_exceptions x where x.id = ref.exception_id;
    return e;
  end if;
  perform private.check_open_occurrence(t, day);
  if new_day is null or new_day <= day or new_day < private.family_today(t.family_id) then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'data_invalida'));
  end if;
  if exists (select 1 from tasks v where v.series_id = t.series_id and private.occurs_on(v, new_day))
     or exists (
       select 1 from occurrence_exceptions x join tasks v on v.id = x.task_id
        where v.series_id = t.series_id and x.kind = 'adiada' and x.new_date = new_day
          and (x.task_id, x.date) <> (t.id, day)) then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'ja_acontece'));
  end if;

  insert into occurrence_exceptions (family_id, child_id, task_id, date, kind, new_date, created_by)
  values (t.family_id, t.child_id, t.id, day, 'adiada', new_day, auth.uid())
  on conflict (task_id, date) do update
    set kind = 'adiada', new_date = excluded.new_date, changes = null, updated_at = now()
  returning * into e;
  perform private.log(t.family_id, t.child_id, 'adiar', 'occurrence_exceptions', e.id,
    jsonb_build_object('tarefa', t.title, 'data', day, 'nova_data', new_day));
  return e;
end $$;

-- Hoje não (T12)
create function public.cancel_occurrence(task uuid, day date)
returns public.occurrence_exceptions
language plpgsql
security definer
set search_path = public
as $$
declare
  t tasks := private.guardian_task(task);
  ref record;
  e occurrence_exceptions;
begin
  select * into ref from private.effective_day(t, day);
  if ref.kind = 'cancelada' and private.repeated('occurrence_exceptions', ref.exception_id, 'hoje_nao') then
    select * into e from occurrence_exceptions x where x.id = ref.exception_id;
    return e;
  end if;
  perform private.check_open_occurrence(t, day);

  insert into occurrence_exceptions (family_id, child_id, task_id, date, kind, created_by)
  values (t.family_id, t.child_id, t.id, day, 'cancelada', auth.uid())
  on conflict (task_id, date) do update
    set kind = 'cancelada', new_date = null, changes = null, updated_at = now()
  returning * into e;
  perform private.log(t.family_id, t.child_id, 'hoje_nao', 'occurrence_exceptions', e.id,
    jsonb_build_object('tarefa', t.title, 'data', day));
  return e;
end $$;

-- Campos inválidos de uma tarefa (regras de tarefas, seção 7). Vazio quando está certa.
create function private.task_errors(t public.tasks)
returns text[]
language plpgsql
stable
set search_path = ''
as $$
declare
  errors text[] := '{}';
  r jsonb := t.recurrence;
  valid boolean;
begin
  if t.title is null or length(btrim(t.title)) not between 1 and 60 then
    errors := array_append(errors, 'title');
  end if;
  if t.icon is null or btrim(t.icon) = '' then
    errors := array_append(errors, 'icon');
  end if;
  if t.pieces is null or t.pieces not between 1 and 10 then
    errors := array_append(errors, 'pieces');
  end if;
  if t.duration_minutes is not null and t.duration_minutes not between 1 and 120 then
    errors := array_append(errors, 'duration_minutes');
  end if;
  -- manhã até 11:59, tarde de 12:00 a 17:59, noite a partir de 18:00. As regras com CASE
  -- ficam numa atribuição: no IF, o PL/pgSQL corta a condição no primeiro THEN.
  valid := t.time is null or case t.period
    when 'manha' then t.time < '12:00'
    when 'tarde' then t.time >= '12:00' and t.time < '18:00'
    else t.time >= '18:00'
  end;
  if not valid then
    errors := array_append(errors, 'time');
  end if;
  -- CASE garante a ordem: jsonb_array_length só roda numa lista
  valid := case
    when jsonb_typeof(r) is distinct from 'object' then false
    when r ->> 'kind' = 'uma_vez' then private.try_date(r ->> 'date') is not null
    when r ->> 'kind' = 'diaria' then true
    when r ->> 'kind' = 'semanal' then
      jsonb_array_length(private.json_list(r -> 'weekdays')) between 1 and 7
      and not exists (
        select 1 from jsonb_array_elements(private.json_list(r -> 'weekdays')) w
         where w::text not in ('0', '1', '2', '3', '4', '5', '6'))
    else false
  end;
  if not valid then
    errors := array_append(errors, 'recurrence');
  end if;
  valid := case
    when jsonb_typeof(t.steps) is distinct from 'array' then false
    else jsonb_array_length(t.steps) <= 10 and not exists (
      select 1 from jsonb_array_elements(t.steps) s
       where length(btrim(coalesce(s ->> 'title', ''))) not between 1 and 80)
  end;
  if not valid then
    errors := array_append(errors, 'steps');
  end if;
  valid := t.choices is null or case
    when jsonb_typeof(t.choices) is distinct from 'array' then false
    else jsonb_array_length(t.choices) = 3
      and jsonb_array_length(private.json_list(t.steps)) = 0
      and not exists (
        select 1 from jsonb_array_elements(t.choices) c
         where length(btrim(coalesce(c ->> 'title', ''))) not between 1 and 40
            or btrim(coalesce(c ->> 'icon', '')) = '')
  end;
  if not valid then
    errors := array_append(errors, 'choices');
  end if;
  return errors;
end $$;

-- Escrita direta de uma tarefa nova pela API: os mesmos campos válidos do formulário
create function private.validate_task_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  errors text[] := private.task_errors(new);
begin
  if cardinality(errors) > 0 then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', errors));
  end if;
  return new;
end $$;

create trigger tasks_validate before insert on tasks
  for each row when (current_user = 'authenticated')
  execute function private.validate_task_insert();

-- conflito_de_versao com quem editou e quando: "Esta tarefa foi alterada por Caio às 18h05"
create function private.check_version(t public.tasks, expected integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if t.version is distinct from expected then
    perform private.fail('conflito_de_versao', jsonb_build_object(
      'por', coalesce((select g.name from public.guardians g where g.id = t.updated_by), 'TaskBot'),
      'em', t.updated_at,
      'versao', t.version));
  end if;
  if t.archived_at is not null or t.ends_on is not null then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'versao_encerrada'));
  end if;
end $$;

-- Corte do "Daqui para frente" (seção 10): hoje, se a de hoje não tem registro nem
-- exceção ou se a tarefa não acontece hoje; senão, amanhã.
create function private.edit_cut(t public.tasks)
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when private.occurs_on(t, d.today)
     and (exists (select 1 from public.task_completions o where o.task_id = t.id and o.date = d.today)
          or exists (select 1 from public.occurrence_exceptions e where e.task_id = t.id and e.date = d.today))
    then d.today + 1
    else d.today
  end
  from (select private.family_today(t.family_id) as today) d
$$;

-- Editar (A08 e A09). changes leva as colunas que mudam, com os nomes do banco.
-- "Daqui para frente" encerra a versão na véspera do corte e cria outra na mesma série,
-- ou muda a própria versão quando ela começa no corte. "Só hoje" (P1) grava a exceção
-- alterada, só antes de a criança mexer na ocorrência de hoje.
create function public.update_task(
  task uuid, expected_version integer, changes jsonb, apply_to text default 'daqui_para_frente'
)
returns public.tasks
language plpgsql
security definer
set search_path = public
as $$
declare
  t tasks := private.guardian_task(task);
  editable constant text[] := array['title', 'icon', 'skill', 'steps', 'recurrence', 'period', 'time',
    'duration_minutes', 'confirmation', 'pieces', 'free_order', 'child_id', 'choices'];
  today_only constant text[] := array['title', 'icon', 'period', 'time', 'duration_minutes', 'steps', 'pieces'];
  n tasks;
  errors text[];
  cut date;
  today date;
  before_row jsonb;
  after_row jsonb;
  e occurrence_exceptions;
begin
  perform private.check_version(t, expected_version);
  if jsonb_typeof(changes) is distinct from 'object' or changes = '{}'::jsonb then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['changes']));
  end if;
  errors := array(select k from jsonb_object_keys(changes) k
                   where k <> all(case when apply_to = 'so_hoje' then today_only else editable end));
  if apply_to not in ('daqui_para_frente', 'so_hoje') then
    errors := array_append(errors, 'apply_to');
  end if;
  if cardinality(errors) > 0 then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', errors));
  end if;

  begin
    n := jsonb_populate_record(t, changes);
  exception when invalid_text_representation or invalid_datetime_format or datetime_field_overflow
                 or numeric_value_out_of_range or invalid_parameter_value then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array(select jsonb_object_keys(changes))));
  end;
  errors := private.task_errors(n);
  today := private.family_today(t.family_id);
  -- Única: uma data de hoje em diante
  if changes ? 'recurrence' and n.recurrence ->> 'kind' = 'uma_vez'
     and private.try_date(n.recurrence ->> 'date') < today then
    errors := array_append(errors, 'recurrence');
  end if;
  if cardinality(errors) > 0 then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', errors));
  end if;

  if apply_to = 'so_hoje' then
    if not private.occurs_on(t, today)
       or exists (select 1 from task_completions o where o.task_id = t.id and o.date = today)
       or exists (select 1 from occurrence_exceptions x
                   where x.task_id = t.id and x.date = today and x.kind <> 'alterada') then
      perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'crianca_ja_mexeu'));
    end if;
    insert into occurrence_exceptions (family_id, child_id, task_id, date, kind, changes, created_by)
    values (t.family_id, t.child_id, t.id, today, 'alterada', changes, auth.uid())
    on conflict (task_id, date) do update
      set changes = occurrence_exceptions.changes || excluded.changes, updated_at = now()
    returning * into e;
    perform private.log(t.family_id, t.child_id, 'editar_so_hoje', 'occurrence_exceptions', e.id,
      jsonb_build_object('tarefa', t.title, 'depois', changes));
    return t;
  end if;

  -- A criança nova também entra na fila (as duas, em ordem de id)
  if n.child_id <> t.child_id then
    if not exists (select 1 from children c where c.id = n.child_id and c.family_id = t.family_id) then
      perform private.fail('fora_da_familia');
    end if;
    perform private.lock_children(array[t.child_id, n.child_id]);
  end if;

  select jsonb_object_agg(k, to_jsonb(t) -> k), jsonb_object_agg(k, to_jsonb(n) -> k)
    into before_row, after_row
    from jsonb_object_keys(changes) k
   where to_jsonb(t) -> k is distinct from to_jsonb(n) -> k;
  if before_row is null then
    return t;
  end if;

  cut := private.edit_cut(t);
  if t.starts_on >= cut then
    update tasks x
       set title = n.title, icon = n.icon, skill = n.skill, steps = n.steps, recurrence = n.recurrence,
           period = n.period, time = n.time, duration_minutes = n.duration_minutes,
           confirmation = n.confirmation, pieces = n.pieces, free_order = n.free_order,
           child_id = n.child_id, choices = n.choices
     where x.id = t.id and x.version = expected_version
    returning * into n;
  else
    update tasks x set ends_on = cut - 1 where x.id = t.id and x.version = expected_version;
    n.id := gen_random_uuid();
    n.starts_on := cut;
    n.ends_on := null;
    n.archived_at := null;
    n.created_at := now();
    insert into tasks select n.* returning * into n;
  end if;
  perform private.log(t.family_id, n.child_id, 'editar', 'tasks', n.id,
    jsonb_build_object('serie', t.series_id, 'corte', cut, 'antes', before_row, 'depois', after_row));
  return n;
end $$;

-- Arquivar (A10): o mesmo corte da edição. Nada é apagado, e o que foi enviado
-- continua na fila.
create function public.archive_task(task uuid, expected_version integer)
returns public.tasks
language plpgsql
security definer
set search_path = public
as $$
declare
  t tasks := private.guardian_task(task);
  cut date;
begin
  if t.archived_at is not null and private.repeated('tasks', t.id, 'arquivar') then
    return t;
  end if;
  perform private.check_version(t, expected_version);
  cut := private.edit_cut(t);
  update tasks x set ends_on = cut - 1, archived_at = now()
   where x.id = t.id and x.version = expected_version
  returning * into t;
  perform private.log(t.family_id, t.child_id, 'arquivar', 'tasks', t.id,
    jsonb_build_object('tarefa', t.title, 'corte', cut));
  return t;
end $$;

-- ---------------------------------------------------------------------------
-- 8. RPCs do responsável: trocas
-- ---------------------------------------------------------------------------

-- Combinar data e aprovar (R02, com o débito) ou Agora não (R03)
create function public.decide_redemption(redemption uuid, approve boolean, scheduled date default null)
returns public.redemptions
language plpgsql
security definer
set search_path = public
as $$
declare
  fam uuid := private.require_guardian();
  rd redemptions;
begin
  select * into rd from redemptions x where x.id = redemption;
  if rd.id is null then
    perform private.fail('nao_encontrado');
  end if;
  if rd.family_id <> fam then
    perform private.fail('fora_da_familia');
  end if;
  if approve is null then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['approve']));
  end if;
  perform private.lock_children(array[rd.child_id]);
  select * into rd from redemptions x where x.id = redemption;

  if rd.status <> 'aguardando' then
    if rd.decided_by = auth.uid()
       and ((approve and rd.status in ('combinada', 'realizada') and rd.scheduled_for is not distinct from scheduled)
            or (not approve and rd.status = 'recusada')) then
      return rd;
    end if;
    perform private.fail_status('redemptions', rd.id, rd.status::text);
  end if;

  update redemptions x
     set status = case when approve then 'combinada' else 'recusada' end::redemption_status,
         decided_by = auth.uid(),
         decided_at = now(),
         scheduled_for = case when approve then scheduled end
   where x.id = rd.id and x.status = 'aguardando'
  returning * into rd;
  if approve then
    insert into piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_by)
    values (rd.family_id, rd.child_id, -rd.cost, 'troca', rd.id::text, 1, auth.uid())
    on conflict (kind, ref_id, seq) do nothing;
  end if;
  perform private.log(rd.family_id, rd.child_id,
    case when approve then 'combinar_troca' else 'recusar_troca' end, 'redemptions', rd.id,
    jsonb_build_object('custo', rd.cost, 'dia', rd.scheduled_for));
  return rd;
end $$;

-- Marcar como realizada (R05). Dá o selo a cada criança da família quando a
-- experiência vira selo de família.
create function public.complete_redemption(redemption uuid)
returns public.redemptions
language plpgsql
security definer
set search_path = public
as $$
declare
  fam uuid := private.require_guardian();
  rd redemptions;
  rw rewards;
begin
  select * into rd from redemptions x where x.id = redemption;
  if rd.id is null then
    perform private.fail('nao_encontrado');
  end if;
  if rd.family_id <> fam then
    perform private.fail('fora_da_familia');
  end if;
  select * into rw from rewards x where x.id = rd.reward_id;
  if rw.family_seal then
    perform private.lock_children(array(select c.id from children c where c.family_id = fam));
  else
    perform private.lock_children(array[rd.child_id]);
  end if;
  select * into rd from redemptions x where x.id = redemption;

  if rd.status = 'realizada' and private.repeated('redemptions', rd.id, 'realizar_troca') then
    return rd;
  end if;
  if rd.status <> 'combinada' then
    perform private.fail_status('redemptions', rd.id, rd.status::text);
  end if;
  update redemptions x set status = 'realizada', completed_at = now()
   where x.id = rd.id and x.status = 'combinada'
  returning * into rd;
  if rw.family_seal then
    insert into achievements (family_id, child_id, key)
    select fam, c.id, 'selo:' || rw.id from children c where c.family_id = fam
    on conflict (child_id, key) do nothing;
  end if;
  perform private.log(rd.family_id, rd.child_id, 'realizar_troca', 'redemptions', rd.id,
    jsonb_build_object('titulo', rw.title, 'selo', rw.family_seal));
  return rd;
end $$;

-- ---------------------------------------------------------------------------
-- 9. Acesso: PIN, sessão da criança, família e convites (ADR-003)
-- ---------------------------------------------------------------------------

-- O PIN confere sem limite de tentativas: sai no lugar de sign_in_child
drop function public.verify_child_pin(uuid, text);

-- Entrar como criança: vincula a sessão anônima ao perfil por 12 horas. No PIN errado,
-- devolve o resultado em vez de lançar erro, porque o raise desfaria o contador.
-- 5 erros seguidos bloqueiam por 15 minutos, contados por criança.
create function public.sign_in_child(child uuid, pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  p child_pins;
  c children;
  max_attempts constant integer := 5;
  lock_time constant interval := interval '15 minutes';
  valid_for constant interval := interval '12 hours';
begin
  if auth.uid() is null then
    perform private.fail('sem_sessao');
  end if;
  -- Só uma sessão anônima vira sessão de criança; o responsável nunca é rebaixado
  if not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) or public.is_guardian() then
    perform private.fail('sessao_nao_anonima');
  end if;

  select * into c from children x where x.id = child;
  -- Trava a linha: duas tentativas simultâneas não leem o mesmo contador
  select * into p from child_pins x where x.child_id = child for update;
  -- Criança inexistente e PIN não cadastrado respondem como PIN errado
  if c.id is null or p.child_id is null then
    return jsonb_build_object('ok', false, 'motivo', 'pin_incorreto', 'tentativas_restantes', max_attempts);
  end if;
  if p.locked_until is not null and p.locked_until > now() then
    return jsonb_build_object('ok', false, 'motivo', 'bloqueado', 'bloqueado_ate', p.locked_until);
  end if;

  if pin is null or p.pin_hash <> crypt(pin, p.pin_hash) then
    update child_pins x
       set failed_attempts = case when p.failed_attempts + 1 >= max_attempts then 0 else p.failed_attempts + 1 end,
           locked_until = case when p.failed_attempts + 1 >= max_attempts then now() + lock_time end
     where x.child_id = child
    returning * into p;
    if p.locked_until is not null then
      return jsonb_build_object('ok', false, 'motivo', 'bloqueado', 'bloqueado_ate', p.locked_until);
    end if;
    return jsonb_build_object('ok', false, 'motivo', 'pin_incorreto',
      'tentativas_restantes', max_attempts - p.failed_attempts);
  end if;

  update child_pins x set failed_attempts = 0, locked_until = null where x.child_id = child;
  insert into child_sessions (auth_uid, child_id, family_id, expires_at)
  values (auth.uid(), c.id, c.family_id, now() + valid_for)
  on conflict (auth_uid) do update
    set child_id = excluded.child_id, family_id = excluded.family_id, created_at = now(),
        expires_at = excluded.expires_at;
  return jsonb_build_object('ok', true, 'child_id', c.id, 'expira_em', now() + valid_for);
end $$;

-- Sair do perfil: a sessão anônima volta a não ler nada
create function public.sign_out_child()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    perform private.fail('sem_sessao');
  end if;
  delete from child_sessions s where s.auth_uid = auth.uid();
end $$;

-- Trocar o PIN: só o responsável da família. Zera o contador e o bloqueio, e ninguém
-- consegue ver o PIN.
drop function public.set_child_pin(uuid, text);
create function public.set_child_pin(child uuid, pin text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  fam uuid := private.require_guardian();
  c children;
begin
  select * into c from children x where x.id = child;
  if c.id is null then
    perform private.fail('nao_encontrado');
  end if;
  if c.family_id <> fam then
    perform private.fail('fora_da_familia');
  end if;
  if pin is null or pin !~ '^[0-9]{4}$' then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['pin']));
  end if;
  insert into child_pins (child_id, pin_hash)
  values (c.id, crypt(pin, gen_salt('bf')))
  on conflict (child_id) do update
    set pin_hash = excluded.pin_hash, failed_attempts = 0, locked_until = null;
  perform private.log(fam, c.id, 'trocar_pin', 'children', c.id);
end $$;

-- Cadastro: cria a família e o primeiro responsável. A sessão anônima e a da criança
-- são recusadas de forma explícita.
create or replace function public.create_family(family_name text, guardian_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_family uuid;
  errors text[] := '{}';
begin
  perform private.require_account();
  if family_name is null or length(btrim(family_name)) not between 1 and 60 then
    errors := array_append(errors, 'family_name');
  end if;
  if guardian_name is null or length(btrim(guardian_name)) not between 1 and 60 then
    errors := array_append(errors, 'guardian_name');
  end if;
  if cardinality(errors) > 0 then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', errors));
  end if;
  insert into families (name) values (btrim(family_name)) returning id into new_family;
  insert into guardians (id, family_id, name, email)
  values (auth.uid(), new_family, btrim(guardian_name), (select u.email from auth.users u where u.id = auth.uid()));
  perform private.log(new_family, null, 'criar_familia', 'families', new_family);
  return new_family;
end $$;

-- Convite para o 2º responsável: código de 8 caracteres, válido por 48 horas, ligado
-- ao e-mail convidado
create function public.create_invite(invite_email text)
returns public.guardian_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  fam uuid := private.require_guardian();
  inv guardian_invites;
begin
  if invite_email is null or btrim(invite_email) !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['invite_email']));
  end if;
  insert into guardian_invites (family_id, email, invited_by)
  values (fam, lower(btrim(invite_email)), auth.uid())
  returning * into inv;
  perform private.log(fam, null, 'convidar', 'guardian_invites', inv.id, jsonb_build_object('email', inv.email));
  return inv;
end $$;

create function public.revoke_invite(invite uuid)
returns public.guardian_invites
language plpgsql
security definer
set search_path = public
as $$
declare
  fam uuid := private.require_guardian();
  inv guardian_invites;
begin
  select * into inv from guardian_invites x where x.id = invite for update;
  if inv.id is null then
    perform private.fail('nao_encontrado');
  end if;
  if inv.family_id <> fam then
    perform private.fail('fora_da_familia');
  end if;
  if inv.revoked_at is not null then
    return inv;
  end if;
  if inv.accepted_at is not null then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'usado'));
  end if;
  update guardian_invites x set revoked_at = now() where x.id = inv.id returning * into inv;
  perform private.log(fam, null, 'revogar_convite', 'guardian_invites', inv.id, jsonb_build_object('email', inv.email));
  return inv;
end $$;

-- Aceitar o convite com o código. Vencido, usado, revogado ou aberto com outro e-mail:
-- convite_invalido, com o motivo para a mensagem da tela.
drop function public.accept_invite(uuid, text);
create function public.accept_invite(invite_code text, guardian_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  inv guardian_invites;
  account_email text;
begin
  perform private.require_account();
  if guardian_name is null or length(btrim(guardian_name)) not between 1 and 60 then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['guardian_name']));
  end if;
  select * into inv from guardian_invites x where x.code = upper(btrim(invite_code)) for update;
  if inv.id is null then
    perform private.fail('nao_encontrado');
  end if;
  select u.email into account_email from auth.users u where u.id = auth.uid();
  if lower(account_email) is distinct from lower(inv.email) then
    perform private.fail('convite_invalido', '{"motivo": "outro_email"}');
  end if;
  if inv.revoked_at is not null then
    perform private.fail('convite_invalido', '{"motivo": "revogado"}');
  end if;
  if inv.accepted_at is not null then
    perform private.fail('convite_invalido', '{"motivo": "usado"}');
  end if;
  if inv.expires_at <= now() then
    perform private.fail('convite_invalido', '{"motivo": "vencido"}');
  end if;

  insert into guardians (id, family_id, name, email)
  values (auth.uid(), inv.family_id, btrim(guardian_name), account_email);
  update guardian_invites x set accepted_at = now() where x.id = inv.id;
  perform private.log(inv.family_id, null, 'aceitar_convite', 'guardian_invites', inv.id);
  return inv.family_id;
end $$;

-- ---------------------------------------------------------------------------
-- 10. Limpeza dos usuários anônimos (ADR-003, regra 7)
-- ---------------------------------------------------------------------------

-- Cada "Entregar para a criança" cria um usuário anônimo, e o Supabase não os apaga.
-- Uma vez por dia, saem os criados há mais de 7 dias sem vínculo válido. A cascata leva
-- a linha de child_sessions junto. É manutenção, não regra de produto.
create function private.delete_stale_anonymous_users()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  removed integer;
begin
  delete from auth.users u
   where u.is_anonymous
     and u.created_at < now() - interval '7 days'
     and not exists (select 1 from public.child_sessions s where s.auth_uid = u.id and s.expires_at > now());
  get diagnostics removed = row_count;
  return removed;
end $$;

create extension if not exists pg_cron with schema pg_catalog;
-- 03h em Brasília (06h UTC). Agendar de novo com o mesmo nome só atualiza o job.
select cron.schedule('limpar-anonimos', '0 6 * * *', 'select private.delete_stale_anonymous_users()');

-- ---------------------------------------------------------------------------
-- 11. Políticas por papel (ADR-003, regras 3 e 4)
-- ---------------------------------------------------------------------------

-- As políticas antigas comparam só a família. Com current_family_id() valendo também
-- para a criança, elas abririam tudo para ela: saem todas.
do $$
declare
  p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

-- Responsável: a família e o papel. As funções vão entre parênteses (select ...) para o
-- Postgres avaliá-las uma vez por consulta, e não por linha.
create policy "responsavel: le a familia" on families for select to authenticated
  using (id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "responsavel: edita a familia" on families for update to authenticated
  using (id = (select public.current_family_id()) and (select public.is_guardian()))
  with check (id = (select public.current_family_id()));
-- O fuso decide o "hoje" da criança
create policy "crianca: le a propria familia" on families for select to authenticated
  using (id = (select public.current_family_id()) and (select public.current_child_id()) is not null);

create policy "responsavel: le os responsaveis" on guardians for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "responsavel: edita o proprio perfil" on guardians for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "responsavel: le os convites" on guardian_invites for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));

create policy "responsavel: le as criancas" on children for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "responsavel: cria crianca" on children for insert to authenticated
  with check (family_id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "responsavel: edita crianca" on children for update to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()))
  with check (family_id = (select public.current_family_id()));
create policy "crianca: le o proprio perfil" on children for select to authenticated
  using (id = (select public.current_child_id()));

create policy "responsavel: le as tarefas" on tasks for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));
-- Só a primeira versão de uma série nasce por escrita direta; as outras, pelo update_task
create policy "responsavel: cria tarefa" on tasks for insert to authenticated
  with check (
    family_id = (select public.current_family_id()) and (select public.is_guardian())
    and series_id = id and ends_on is null and archived_at is null
    and exists (select 1 from children c where c.id = child_id and c.family_id = tasks.family_id));
create policy "crianca: le as proprias tarefas" on tasks for select to authenticated
  using (child_id = (select public.current_child_id()));

create policy "responsavel: le as experiencias" on rewards for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "responsavel: cria experiencia" on rewards for insert to authenticated
  with check (family_id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "responsavel: edita experiencia" on rewards for update to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()))
  with check (family_id = (select public.current_family_id()));
create policy "crianca: le as experiencias ativas" on rewards for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.current_child_id()) is not null
         and archived_at is null);

create policy "responsavel: le a agenda" on school_events for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "responsavel: cria evento" on school_events for insert to authenticated
  with check (family_id = (select public.current_family_id()) and (select public.is_guardian())
              and exists (select 1 from children c where c.id = child_id and c.family_id = school_events.family_id));
create policy "responsavel: edita evento" on school_events for update to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()))
  with check (family_id = (select public.current_family_id())
              and exists (select 1 from children c where c.id = child_id and c.family_id = school_events.family_id));
create policy "responsavel: apaga evento" on school_events for delete to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "crianca: le a propria agenda" on school_events for select to authenticated
  using (child_id = (select public.current_child_id()));

create policy "responsavel: le os alertas" on alerts for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));
create policy "responsavel: marca alerta como lido" on alerts for update to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()))
  with check (family_id = (select public.current_family_id()));

create policy "responsavel: le o historico" on activity_log for select to authenticated
  using (family_id = (select public.current_family_id()) and (select public.is_guardian()));

-- Só leitura: a escrita é das RPCs. A criança lê só o que é dela.
do $$
declare
  t text;
begin
  foreach t in array array['task_completions', 'occurrence_exceptions', 'day_orders', 'piece_ledger',
                           'achievements', 'redemptions'] loop
    execute format(
      'create policy "responsavel: le" on public.%I for select to authenticated
         using (family_id = (select public.current_family_id()) and (select public.is_guardian()))', t);
    execute format(
      'create policy "crianca: le os proprios" on public.%I for select to authenticated
         using (child_id = (select public.current_child_id()))', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- 12. Permissões: a segunda barreira, além da RLS
-- ---------------------------------------------------------------------------

-- A chave anon não lê nem grava nada. truncate ignora a RLS.
revoke all on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;

-- Escrita só pelas RPCs
revoke insert, update, delete on task_completions, occurrence_exceptions, day_orders, achievements,
  redemptions, guardian_invites, guardians, families, alerts from authenticated;
revoke update, delete on tasks, children from authenticated;
revoke delete on rewards from authenticated;

-- Escrita direta só nas colunas do formulário
grant update (name, timezone, alert_settings) on families to authenticated;
grant update (name) on guardians to authenticated;
grant update (name, birth_date, interface_override, preferences, robot_name, school_year) on children to authenticated;
grant update (read_at) on alerts to authenticated;

-- Funções: o Postgres dá execute a public por padrão. Só quem tem sessão chama as RPCs,
-- e as funções internas ficam só para o dono.
revoke execute on all functions in schema private from public, anon, authenticated;
do $$
declare
  f regprocedure;
begin
  for f in
    select p.oid::regprocedure
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.proname in (
         'is_guardian', 'current_child_id', 'current_family_id',
         'choose_option', 'start_task', 'advance_step', 'pause_task', 'resume_task', 'request_help',
         'submit_task', 'reorder_day', 'request_redemption', 'cancel_redemption', 'mark_achievement_seen',
         'approve_completion', 'approve_in_batch', 'review_completion', 'undo_approval', 'correct_autonomy',
         'postpone_occurrence', 'cancel_occurrence', 'update_task', 'archive_task',
         'decide_redemption', 'complete_redemption',
         'sign_in_child', 'sign_out_child', 'set_child_pin', 'create_family',
         'create_invite', 'revoke_invite', 'accept_invite')
  loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
