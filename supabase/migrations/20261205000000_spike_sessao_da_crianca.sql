-- SPIKE A — sessão própria da criança: login anônimo + vínculo por PIN (decisão de 28/11).
-- Descartável (branch spike/sessao-da-crianca). O desenho definitivo entra no S1-01/S1-02.
--
-- Fluxo: o responsável escolhe "entregar para a criança"; o app encerra a sessão dele,
-- chama signInAnonymously() e depois sign_in_child(child, pin). A sessão anônima fica
-- vinculada ao perfil em child_sessions até expires_at.

-- Tentativas de PIN contadas no banco, por criança (não por sessão: uma sessão anônima nova
-- não zera o contador).
alter table child_pins
  add column failed_attempts integer not null default 0,
  add column locked_until timestamptz;

create table child_sessions (
  auth_uid uuid primary key references auth.users (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  family_id uuid not null references families (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create index on child_sessions (child_id);

-- Sem políticas: só as funções security definer leem e escrevem
alter table child_sessions enable row level security;

-- ---------------------------------------------------------------------------
-- Papéis
-- ---------------------------------------------------------------------------

create or replace function public.is_guardian()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from guardians where id = auth.uid())
$$;

create or replace function public.current_child_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select child_id from child_sessions where auth_uid = auth.uid() and expires_at > now()
$$;

-- Responsável ou criança
create or replace function public.current_family_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select family_id from guardians where id = auth.uid()),
    (select family_id from child_sessions where auth_uid = auth.uid() and expires_at > now())
  )
$$;

-- ---------------------------------------------------------------------------
-- Políticas por papel (só as tabelas que o spike exercita)
-- ---------------------------------------------------------------------------

-- Com current_family_id() valendo também para a criança, o "acesso total" da família
-- passaria a valer para ela: as políticas antigas ficam só para o responsável.
do $$
declare t text;
begin
  foreach t in array array['guardian_invites', 'children', 'tasks', 'task_completions', 'rewards', 'redemptions', 'school_events']
  loop
    execute format('drop policy "familia: acesso total" on %I', t);
    execute format(
      'create policy "responsavel: acesso total" on %I for all using (family_id = public.current_family_id() and public.is_guardian()) with check (family_id = public.current_family_id() and public.is_guardian())',
      t
    );
  end loop;
end $$;

-- Achado do spike: com current_family_id() valendo para a criança, toda política que só compara
-- a família passa a valer para ela. Em guardians, a criança leria nome e e-mail dos responsáveis.
drop policy "responsaveis: ver a família" on guardians;
create policy "responsaveis: ver a família" on guardians
  for select using (family_id = public.current_family_id() and public.is_guardian());

drop policy "familia: ver a própria" on families;
create policy "familia: ver a própria" on families
  for select using (id = public.current_family_id());
drop policy "familia: editar a própria" on families;
create policy "familia: responsável edita" on families
  for update using (id = public.current_family_id() and public.is_guardian());

-- Criança: só leitura, só os próprios dados. Escrita só pelas RPCs.
create policy "crianca: ver o próprio perfil" on children
  for select using (id = public.current_child_id());
create policy "crianca: ver as próprias tarefas" on tasks
  for select using (child_id = public.current_child_id());
create policy "crianca: ver as próprias conclusões" on task_completions
  for select using (child_id = public.current_child_id());
create policy "crianca: ver as experiências da família" on rewards
  for select using (family_id = public.current_family_id() and active);
create policy "crianca: ver os próprios pedidos" on redemptions
  for select using (child_id = public.current_child_id());
create policy "crianca: ver a própria agenda" on school_events
  for select using (child_id = public.current_child_id());

-- ---------------------------------------------------------------------------
-- Acesso da criança
-- ---------------------------------------------------------------------------

-- Devolve um resultado em vez de lançar erro no PIN errado: um `raise` desfaria
-- o incremento de failed_attempts junto com a transação.
create or replace function public.sign_in_child(child uuid, pin text)
returns jsonb
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  p child_pins;
  c children;
  max_tentativas constant integer := 5;
  bloqueio constant interval := interval '15 minutes';
  validade constant interval := interval '12 hours';
begin
  if auth.uid() is null then
    raise exception 'sem_sessao' using errcode = 'P0001';
  end if;
  -- Só uma sessão anônima vira sessão de criança; o responsável nunca é rebaixado
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) is not true or public.is_guardian() then
    raise exception 'sessao_nao_anonima' using errcode = 'P0001';
  end if;

  select * into c from children where id = child;
  -- Trava a linha: duas tentativas simultâneas não leem o mesmo contador
  select * into p from child_pins where child_id = child for update;
  if c.id is null or p.child_id is null then
    return jsonb_build_object('ok', false, 'motivo', 'pin_incorreto');
  end if;

  if p.locked_until is not null and p.locked_until > now() then
    return jsonb_build_object('ok', false, 'motivo', 'bloqueado', 'bloqueado_ate', p.locked_until);
  end if;

  if p.pin_hash <> crypt(pin, p.pin_hash) then
    update child_pins
      set failed_attempts = case when p.failed_attempts + 1 >= max_tentativas then 0 else p.failed_attempts + 1 end,
          locked_until = case when p.failed_attempts + 1 >= max_tentativas then now() + bloqueio else null end
      where child_id = child
      returning * into p;
    if p.locked_until is not null then
      return jsonb_build_object('ok', false, 'motivo', 'bloqueado', 'bloqueado_ate', p.locked_until);
    end if;
    return jsonb_build_object('ok', false, 'motivo', 'pin_incorreto', 'tentativas_restantes', max_tentativas - p.failed_attempts);
  end if;

  update child_pins set failed_attempts = 0, locked_until = null where child_id = child;
  insert into child_sessions (auth_uid, child_id, family_id, expires_at)
    values (auth.uid(), c.id, c.family_id, now() + validade)
    on conflict (auth_uid) do update
      set child_id = excluded.child_id, family_id = excluded.family_id, created_at = now(), expires_at = excluded.expires_at;
  return jsonb_build_object('ok', true, 'child_id', c.id, 'expira_em', now() + validade);
end $$;

create or replace function public.sign_out_child()
returns void
language sql
security definer
set search_path = public
as $$
  delete from child_sessions where auth_uid = auth.uid();
$$;

-- set_child_pin já checa a família; agora também exige responsável
create or replace function public.set_child_pin(child uuid, pin text)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
begin
  if not public.is_guardian() then
    raise exception 'so_responsavel' using errcode = 'P0001';
  end if;
  if pin !~ '^[0-9]{4}$' then
    raise exception 'pin_invalido' using errcode = 'P0001';
  end if;
  insert into child_pins (child_id, pin_hash)
  select id, crypt(pin, gen_salt('bf')) from children
  where id = child and family_id = public.current_family_id()
  on conflict (child_id) do update set pin_hash = excluded.pin_hash, failed_attempts = 0, locked_until = null;
end $$;

-- ---------------------------------------------------------------------------
-- Duas RPCs para provar a separação de papéis
-- ---------------------------------------------------------------------------

-- Criança: "terminei" (sobe para a fila do responsável)
create or replace function public.submit_task(task uuid)
returns task_completions
language plpgsql
security definer
set search_path = public
as $$
declare
  t tasks;
  r task_completions;
begin
  select * into t from tasks where id = task and child_id = public.current_child_id();
  if t.id is null then
    raise exception 'tarefa_nao_encontrada' using errcode = 'P0001';
  end if;
  insert into task_completions (family_id, task_id, child_id, date)
    values (t.family_id, t.id, t.child_id, current_date)
    on conflict (task_id, date) do nothing
    returning * into r;
  -- Repetir a ação não repete o efeito: devolve a conclusão que já existe
  if r.id is null then
    select * into r from task_completions where task_id = t.id and date = current_date;
  end if;
  return r;
end $$;

-- Responsável: aprovar (guarda de status contra dois responsáveis ao mesmo tempo)
create or replace function public.approve_completion(completion uuid, level autonomy)
returns task_completions
language plpgsql
security definer
set search_path = public
as $$
declare r task_completions;
begin
  if not public.is_guardian() then
    raise exception 'so_responsavel' using errcode = 'P0001';
  end if;
  update task_completions
    set status = 'aprovada', autonomy = level, approved_by = auth.uid(), approved_at = now()
    where id = completion and family_id = public.current_family_id() and status = 'aguardando'
    returning * into r;
  if r.id is null then
    raise exception 'ja_aprovada_ou_inexistente' using errcode = 'P0001';
  end if;
  return r;
end $$;

-- As RPCs são chamadas por quem tem sessão; nada para o papel anon
revoke execute on function public.sign_in_child(uuid, text) from anon, public;
revoke execute on function public.sign_out_child() from anon, public;
revoke execute on function public.submit_task(uuid) from anon, public;
revoke execute on function public.approve_completion(uuid, autonomy) from anon, public;
revoke execute on function public.set_child_pin(uuid, text) from anon, public;
grant execute on function public.sign_in_child(uuid, text) to authenticated;
grant execute on function public.sign_out_child() to authenticated;
grant execute on function public.submit_task(uuid) to authenticated;
grant execute on function public.approve_completion(uuid, autonomy) to authenticated;
grant execute on function public.set_child_pin(uuid, text) to authenticated;
