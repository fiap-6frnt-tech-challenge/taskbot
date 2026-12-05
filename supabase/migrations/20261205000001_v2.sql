-- TaskBot · migração v2, parte 2: o esquema dos ADRs 001 a 004 (S1-01)
--
-- Roda depois da parte 1 (valores dos enums), sem alterar a migração inicial.
--
-- Fica para as próximas tasks:
--   - S1-02: funções de papel, políticas por papel, RPCs e limpeza dos usuários anônimos.
--     As tabelas novas nascem com RLS ligada e sem política: até lá, ninguém lê nem grava
--     nelas pela API.
--   - Depois do S1-03: o adaptador atual ainda lê e grava tasks.choice_group,
--     children.pieces, children.skill_xp e rewards.active. Essas colunas saem depois que
--     ele for trocado. O saldo e os pontos passam a vir de child_balances e child_skill_xp.

-- Funções internas dos gatilhos e dos padrões. O schema não é exposto pela API.
create schema if not exists private;

-- ---------------------------------------------------------------------------
-- 1. Famílias e crianças
-- ---------------------------------------------------------------------------

-- O fuso decide o "hoje" da família (ADR-004, regra 10). As preferências de alerta
-- ("o que avisar" e horário do resumo) seguem o padrão do domínio quando faltam.
alter table families
  add column timezone text not null default 'America/Sao_Paulo',
  add column alert_settings jsonb not null default '{}'::jsonb;

-- Só o necessário (minimização): o ano escolar é opcional. O nome do robô também fica
-- opcional no banco enquanto o adaptador atual não o envia; o formulário (S2-08) exige.
alter table children
  add column robot_name text,
  add column school_year text;

-- ---------------------------------------------------------------------------
-- 2. Tarefas: versões, trava otimista e "Eu escolho"
-- ---------------------------------------------------------------------------

-- Editar "Daqui para frente" encerra a versão na véspera do corte (ends_on) e cria
-- outra na mesma série (series_id = id da primeira versão). A versão antiga não muda
-- mais. Arquivar usa o mesmo corte: a tarefa nunca é apagada.
alter table tasks
  add column series_id uuid,
  add column starts_on date,
  add column ends_on date,
  add column version integer not null default 1,
  add column archived_at timestamptz,
  add column duration_minutes smallint check (duration_minutes between 1 and 120),
  -- As 3 opções do "Eu escolho": [{ title, icon, hint? }]. Substitui choice_group.
  add column choices jsonb,
  add column updated_by uuid references guardians (id),
  add column updated_at timestamptz not null default now();

update tasks t
   set series_id = t.id,
       starts_on = (t.created_at at time zone f.timezone)::date,
       updated_at = t.created_at
  from families f
 where f.id = t.family_id;

alter table tasks
  alter column series_id set not null,
  alter column starts_on set not null,
  add foreign key (series_id) references tasks (id),
  drop constraint tasks_pieces_check,
  add constraint tasks_pieces_check check (pieces between 1 and 10),
  add constraint tasks_choices_check check (
    choices is null
    or case when jsonb_typeof(choices) = 'array' then jsonb_array_length(choices) = 3 else false end
  ),
  -- Tarefa com opções não tem etapas (regras de tarefas, seção 7)
  add constraint tasks_choices_without_steps check (choices is null or steps = '[]'::jsonb);

create index on tasks (series_id);
create index on tasks (family_id);

-- Toda escrita na tarefa soma 1 em version, inclusive encerrar a versão no corte, e
-- guarda quem e quando: "Esta tarefa foi alterada por Caio às 18h05" (ADR-004, regra 7).
-- Na primeira versão, a série é o próprio id, e a vigência começa no dia da criação,
-- no fuso da família, quando quem grava não informa o corte.
create function private.stamp_task()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.updated_by := coalesce(
    (select g.id from public.guardians g where g.id = (select auth.uid())),
    new.updated_by
  );
  if tg_op = 'INSERT' then
    new.version := 1;
    new.series_id := coalesce(new.series_id, new.id);
    if new.starts_on is null then
      select (now() at time zone f.timezone)::date into new.starts_on
        from public.families f
       where f.id = new.family_id;
    end if;
  else
    new.version := old.version + 1;
  end if;
  return new;
end $$;

create trigger tasks_stamp before insert or update on tasks
  for each row execute function private.stamp_task();

-- ---------------------------------------------------------------------------
-- 3. Conclusões → ocorrências
-- ---------------------------------------------------------------------------

-- A ocorrência é a tarefa num dia (ADR-001). `date` é a data prevista e, com task_id,
-- a identidade: unique (task_id, date) continua. A ocorrência adiada mantém a data
-- prevista, e a nova data fica só na exceção.
alter table task_completions
  alter column status set default 'a_fazer',
  add column step_index smallint not null default 0 check (step_index >= 0),
  -- Tempo do relógio, guardado ao pausar
  add column elapsed_seconds integer not null default 0 check (elapsed_seconds >= 0),
  -- Opção do "Eu escolho" (0 a 2)
  add column choice smallint check (choice between 0 and 2),
  add column started_at timestamptz,
  add column submitted_at timestamptz,
  -- Cópia feita no primeiro registro. A fila, o histórico e o crédito usam a cópia.
  add column title text,
  add column skill skill,
  add column pieces integer,
  -- Pontos de evolução creditados (25, 12 ou 6): 0 até Feito, 0 de novo no Desfazer e,
  -- na correção de autonomia, o maior valor já creditado (ADR-002)
  add column xp smallint not null default 0 check (xp >= 0),
  -- Quantas vezes a ocorrência foi aprovada. Entra na chave do extrato, para que aprovar
  -- de novo depois de um Desfazer gere lançamentos novos.
  add column approval_seq integer not null default 0 check (approval_seq >= 0);

update task_completions o
   set title = t.title, skill = t.skill, pieces = t.pieces
  from tasks t
 where t.id = o.task_id;

alter table task_completions
  alter column title set not null,
  alter column skill set not null,
  alter column pieces set not null,
  -- A tarefa é arquivada, nunca apagada, e o histórico fica
  drop constraint task_completions_task_id_fkey,
  add constraint task_completions_task_id_fkey foreign key (task_id) references tasks (id) on delete restrict;

-- Quem cria a ocorrência sem a cópia (o adaptador atual, por exemplo) recebe a da
-- tarefa. A RPC informa a cópia quando ela é outra: no "Eu escolho", o título da opção
-- escolhida; no "Só hoje", os valores do dia.
create function private.copy_task_to_occurrence()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  task public.tasks;
begin
  if new.title is null or new.skill is null or new.pieces is null then
    select * into task from public.tasks t where t.id = new.task_id;
    new.title := coalesce(new.title, task.title);
    new.skill := coalesce(new.skill, task.skill);
    new.pieces := coalesce(new.pieces, task.pieces);
  end if;
  return new;
end $$;

create trigger task_completions_copy_task before insert on task_completions
  for each row execute function private.copy_task_to_occurrence();

-- ---------------------------------------------------------------------------
-- 4. Exceções do dia
-- ---------------------------------------------------------------------------

create type exception_kind as enum ('adiada', 'cancelada', 'alterada');

-- Uma linha por ocorrência: adiar de novo atualiza a mesma linha, e vale a última data.
-- `date` é a data prevista. As consultas por período juntam `date` e `new_date`.
-- `alterada` guarda os campos mudados no "Só hoje" (P1).
create table occurrence_exceptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  task_id uuid not null references tasks (id) on delete restrict,
  date date not null,
  kind exception_kind not null,
  new_date date,
  changes jsonb,
  reason text,
  created_by uuid not null references guardians (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (task_id, date),
  check ((kind = 'adiada') = (new_date is not null)),
  check (new_date is null or new_date > date),
  check ((kind = 'alterada') = (changes is not null))
);

create index on occurrence_exceptions (child_id, date);
create index on occurrence_exceptions (child_id, new_date) where new_date is not null;

-- ---------------------------------------------------------------------------
-- 5. Ordem livre do dia
-- ---------------------------------------------------------------------------

-- A escolha do "Eu escolho" fica na ocorrência (task_completions.choice). Aqui fica só
-- a ordem que a criança deu, no dia e no período, às tarefas com ordem livre.
create table day_orders (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  date date not null,
  period day_period not null,
  task_ids uuid[] not null,
  updated_at timestamptz not null default now(),
  unique (child_id, date, period)
);

-- ---------------------------------------------------------------------------
-- 6. Extrato e pontos
-- ---------------------------------------------------------------------------

-- Sem `ajuste`: nenhuma regra usa, e ele abriria um jeito de tirar peças à mão (ADR-002).
create type ledger_kind as enum ('tarefa', 'bonus', 'troca', 'estorno');

-- O saldo é a soma do extrato. O extrato só cresce: corrigir é lançar um estorno.
-- ref_id aponta para:
--   - tarefa e o estorno dela: a ocorrência;
--   - troca e o estorno dela: o pedido;
--   - bônus e o estorno dele: '<child_id>:<segunda-feira da semana>'.
-- seq é o approval_seq da ocorrência; no bônus, quantas vezes o bônus da semana foi dado;
-- na troca, sempre 1. created_by vazio quer dizer TaskBot (confirmação automática ou bônus).
-- O id é sequencial porque a ordem de gravação explica o saldo linha a linha, e as
-- linhas de uma mesma aprovação têm o mesmo created_at.
create table piece_ledger (
  id bigint generated always as identity primary key,
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  amount integer not null check (amount <> 0),
  kind ledger_kind not null,
  ref_id text not null,
  seq integer not null check (seq > 0),
  created_by uuid references guardians (id),
  created_at timestamptz not null default now(),
  unique (kind, ref_id, seq),
  -- Tarefa e bônus entram, troca sai, e o estorno é o oposto do que ele desfaz
  check (
    case kind
      when 'tarefa' then amount > 0
      when 'bonus' then amount > 0
      when 'troca' then amount < 0
      else true
    end
  )
);

create index on piece_ledger (child_id, id);

-- Saldo de peças: `pieces` é a soma do extrato, `reserved` a soma dos pedidos aguardando
-- e `available` o que a criança pode usar. security_invoker: a view lê as tabelas com a
-- RLS de quem consulta (ADR-003).
create view child_balances with (security_invoker = true) as
select c.id as child_id,
       c.family_id,
       coalesce(l.pieces, 0) as pieces,
       coalesce(r.reserved, 0) as reserved,
       coalesce(l.pieces, 0) - coalesce(r.reserved, 0) as available
  from children c
  left join (select child_id, sum(amount)::integer as pieces from piece_ledger group by child_id) l
    on l.child_id = c.id
  left join (
    select child_id, sum(cost)::integer as reserved from redemptions where status = 'aguardando' group by child_id
  ) r on r.child_id = c.id;

-- Pontos por habilidade: a soma de xp das ocorrências feitas, pela habilidade copiada.
-- É a fonte única; as 4 habilidades aparecem para cada criança, mesmo com 0.
create view child_skill_xp with (security_invoker = true) as
select c.id as child_id,
       c.family_id,
       s.skill,
       coalesce(sum(o.xp), 0)::integer as xp
  from children c
 cross join unnest(enum_range(null::skill)) as s (skill)
  left join task_completions o
    on o.child_id = c.id and o.skill = s.skill and o.status = 'feita'
 group by c.id, c.family_id, s.skill;

-- ---------------------------------------------------------------------------
-- 7. Conquistas
-- ---------------------------------------------------------------------------

-- Chaves do ADR-002: nivel:<habilidade>:<2, 3 ou 4>, rara:<peça>, selo:<id da experiência>
-- e selo:familia_em_equipe (P1). O selo de família é gravado para cada criança da
-- família, e cada uma celebra uma vez (seen_at). Conquista não se perde: o S1-02 não
-- cria política de delete.
create table achievements (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  key text not null,
  earned_at timestamptz not null default now(),
  seen_at timestamptz,
  unique (child_id, key)
);

-- ---------------------------------------------------------------------------
-- 8. Alertas e histórico
-- ---------------------------------------------------------------------------

-- Pedido de ajuda, tarefa aguardando confirmação, pedido de troca e evento escolar de
-- amanhã (S2-02). O resumo diário é calculado, não gravado.
create type alert_kind as enum ('ajuda', 'aguardando', 'troca', 'agenda');

-- ref_id aponta para a ocorrência (ajuda e aguardando), o pedido (troca), o evento
-- (agenda) ou, no pedido de ajuda fora de uma tarefa, a criança. `data` guarda os
-- detalhes, como a etapa do pedido de ajuda.
create table alerts (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid references children (id) on delete cascade,
  kind alert_kind not null,
  ref_id text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

-- Um alerta aberto por ocorrência: pedir ajuda de novo não cria outro até ele ser lido
create unique index on alerts (kind, ref_id) where read_at is null;
create index on alerts (family_id, created_at desc);

-- "Quem fez o quê". Do responsável, todas as ações, com o antes e o depois nas edições;
-- da criança, terminar, pedir ajuda, escolher e trocar a ordem (regras de tarefas,
-- seção 6). Ator vazio quer dizer TaskBot. child_id é a criança de quem a ação trata,
-- para o histórico sair junto quando o perfil é excluído (S3-03).
create table activity_log (
  id bigint generated always as identity primary key,
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid references children (id) on delete cascade,
  actor_guardian_id uuid references guardians (id),
  actor_child_id uuid references children (id) on delete cascade,
  action text not null,
  -- Nome da tabela (tasks, task_completions, redemptions...)
  entity text not null,
  entity_id uuid,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  check (actor_guardian_id is null or actor_child_id is null)
);

create index on activity_log (family_id, id desc);

-- O extrato e o histórico só crescem (ADR-004, regra 9): o gatilho recusa update e
-- delete de todos, inclusive dentro das RPCs e com a conexão de serviço. A exceção é a
-- exclusão de dados (S3-03): quando a família ou a criança some, a cascata leva as
-- linhas dela junto.
create function private.reject_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rec jsonb := to_jsonb(old);
begin
  if tg_op = 'DELETE' and (
    not exists (select 1 from public.families f where f.id = (rec ->> 'family_id')::uuid)
    or exists (
      select 1
        from (values (rec ->> 'child_id'), (rec ->> 'actor_child_id')) as ref (child_id)
       where ref.child_id is not null
         and not exists (select 1 from public.children c where c.id = ref.child_id::uuid)
    )
  ) then
    return old;
  end if;
  raise exception 'acao_nao_permitida'
    using errcode = 'P0001',
          detail = jsonb_build_object('motivo', 'so_inclusao', 'tabela', tg_table_name)::text,
          hint = 'O extrato e o histórico só crescem. Para corrigir, lance um estorno.';
end $$;

create trigger piece_ledger_append_only before update or delete on piece_ledger
  for each row execute function private.reject_change();
create trigger activity_log_append_only before update or delete on activity_log
  for each row execute function private.reject_change();

-- Os cadastros com escrita direta (ADR-004, regra 1) gravam o histórico por gatilho.
-- O gatilho só dispara para a escrita que vem da API (current_user = 'authenticated').
-- Dentro de uma RPC (security definer), o current_user é o dono da função: a própria
-- RPC grava o histórico, com a ação do domínio. A conexão de serviço também não gera
-- histórico. Os argumentos do gatilho são as colunas que ficam fora do histórico.
create function private.log_direct_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  ignored text[] := coalesce(tg_argv, '{}');
  before_row jsonb;
  after_row jsonb;
  rec jsonb;
  changed jsonb;
begin
  if tg_op <> 'INSERT' then
    before_row := to_jsonb(old) - ignored;
  end if;
  if tg_op <> 'DELETE' then
    after_row := to_jsonb(new) - ignored;
  end if;
  rec := coalesce(after_row, before_row);

  -- Na edição, só os campos que mudaram
  if tg_op = 'UPDATE' then
    select jsonb_object_agg(a.key, a.value) into changed
      from jsonb_each(after_row) a
     where a.value is distinct from before_row -> a.key;
    if changed is null then
      return null;
    end if;
    select jsonb_object_agg(c.key, before_row -> c.key) into before_row
      from jsonb_each(changed) c;
    after_row := changed;
  end if;

  insert into public.activity_log (family_id, child_id, actor_guardian_id, action, entity, entity_id, data)
  values (
    -- families não tem family_id
    coalesce(rec ->> 'family_id', rec ->> 'id')::uuid,
    -- A criança de quem a ação trata (em children, a própria linha)
    (case when tg_table_name = 'children' then rec ->> 'id' else rec ->> 'child_id' end)::uuid,
    (select g.id from public.guardians g where g.id = (select auth.uid())),
    case tg_op when 'INSERT' then 'criar' when 'UPDATE' then 'editar' else 'apagar' end,
    tg_table_name,
    (rec ->> 'id')::uuid,
    case tg_op
      when 'INSERT' then jsonb_build_object('depois', after_row)
      when 'DELETE' then jsonb_build_object('antes', before_row)
      else jsonb_build_object('antes', before_row, 'depois', after_row)
    end
  );
  return null;
end $$;

create trigger families_activity_log after update on families
  for each row when (current_user = 'authenticated')
  execute function private.log_direct_write();
-- pieces e skill_xp: colunas antigas, ainda gravadas pelo adaptador atual a cada aprovação.
-- Sem delete: excluir o perfil é uma RPC (S3-03), e o histórico não guarda os dados de
-- uma criança excluída.
create trigger children_activity_log after insert or update on children
  for each row when (current_user = 'authenticated')
  execute function private.log_direct_write('pieces', 'skill_xp');
create trigger tasks_activity_log after insert or update or delete on tasks
  for each row when (current_user = 'authenticated')
  execute function private.log_direct_write('version', 'updated_at', 'updated_by');
create trigger rewards_activity_log after insert or update or delete on rewards
  for each row when (current_user = 'authenticated')
  execute function private.log_direct_write();
create trigger school_events_activity_log after insert or update or delete on school_events
  for each row when (current_user = 'authenticated')
  execute function private.log_direct_write();

-- ---------------------------------------------------------------------------
-- 9. Convites
-- ---------------------------------------------------------------------------

-- 8 caracteres de um alfabeto sem 0, O, 1 e I, que se confundem na leitura
create function private.new_invite_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(b.bytes, i) % 32 + 1, 1), '' order by i)
    from (select extensions.gen_random_bytes(8) as bytes) b, generate_series(0, 7) i
$$;

-- O convite vale 48 horas, para o e-mail convidado. accept_invite(code, name) entra no
-- S1-02 e responde convite_invalido com o motivo: vencido, usado, revogado ou outro_email.
alter table guardian_invites
  add column code text not null unique default private.new_invite_code()
    check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  add column expires_at timestamptz not null default now() + interval '48 hours',
  add column revoked_at timestamptz;

create index on guardian_invites (family_id);

-- ---------------------------------------------------------------------------
-- 10. PIN e sessão da criança (ADR-003)
-- ---------------------------------------------------------------------------

-- As tentativas contam por criança, no banco: 5 erros seguidos bloqueiam por 15 minutos.
alter table child_pins
  add column failed_attempts smallint not null default 0 check (failed_attempts >= 0),
  add column locked_until timestamptz;

-- A sessão anônima vinculada ao perfil por sign_in_child (S1-02). O vínculo vale
-- 12 horas (expires_at). Apagar o usuário anônimo leva o vínculo junto.
create table child_sessions (
  auth_uid uuid primary key references auth.users (id) on delete cascade,
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index on child_sessions (child_id);

-- ---------------------------------------------------------------------------
-- 11. Trocas e experiências (ADR-002)
-- ---------------------------------------------------------------------------

-- O pedido reserva as peças; "Combinar data e aprovar" debita, com o dia combinado
-- opcional (scheduled_for). cost continua sendo a cópia do custo no pedido.
alter table redemptions
  alter column status set default 'aguardando',
  add column scheduled_for date,
  add column completed_at timestamptz,
  add column cancelled_at timestamptz;

-- Um pedido aguardando por criança e experiência: pedir de novo devolve o mesmo
create unique index on redemptions (child_id, reward_id) where status = 'aguardando';
create index on redemptions (family_id) where status = 'aguardando';

-- "Vira selo de família" e arquivamento no lugar de active (que fica até o S1-03)
alter table rewards
  add column family_seal boolean not null default false,
  add column archived_at timestamptz,
  drop constraint rewards_cost_check,
  add constraint rewards_cost_check check (cost between 1 and 500);

update rewards set archived_at = now() where not active;

-- ---------------------------------------------------------------------------
-- 12. RLS e permissões
-- ---------------------------------------------------------------------------

-- RLS ligada e nenhuma política: as políticas por papel entram no S1-02 (ADR-003).
alter table occurrence_exceptions enable row level security;
alter table day_orders enable row level security;
alter table piece_ledger enable row level security;
alter table achievements enable row level security;
alter table alerts enable row level security;
alter table activity_log enable row level security;
alter table child_sessions enable row level security;

-- Segunda barreira, além da RLS: pela API, ninguém escreve no extrato nem no histórico
-- (só as RPCs, como dono), e ninguém toca no PIN nem no vínculo da sessão.
revoke insert, update, delete, truncate on piece_ledger, activity_log from anon, authenticated;
revoke all on child_pins, child_sessions from anon, authenticated;
