-- TaskBot · esquema inicial
-- Cada família só enxerga os próprios dados (RLS por família).
-- Responsáveis entram com e-mail e senha (Supabase Auth).
-- Crianças não têm conta: usam um perfil com PIN dentro da sessão de um responsável.

create extension if not exists pgcrypto;

create type skill as enum ('estudos', 'organizacao', 'autocuidado', 'casa');
create type autonomy as enum ('sozinho', 'com_lembrete', 'com_ajuda');
create type interface_mode as enum ('atelie', 'laboratorio');
create type day_period as enum ('manha', 'tarde', 'noite');
create type confirmation_level as enum ('automatica', 'responsavel');
create type completion_status as enum ('aguardando', 'aprovada');
create type redemption_status as enum ('pendente', 'aprovado', 'recusado');
create type school_event_kind as enum ('prova', 'entrega', 'evento');

create table families (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table guardians (
  id uuid primary key references auth.users (id) on delete cascade,
  family_id uuid not null references families (id) on delete cascade,
  name text not null,
  email text not null,
  created_at timestamptz not null default now()
);

create table guardian_invites (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  email text not null,
  invited_by uuid not null references guardians (id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

create table children (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  name text not null,
  birth_date date not null,
  interface_override interface_mode,
  preferences jsonb not null default '{}'::jsonb,
  pieces integer not null default 0 check (pieces >= 0),
  skill_xp jsonb not null default '{"estudos":0,"organizacao":0,"autocuidado":0,"casa":0}'::jsonb,
  created_at timestamptz not null default now()
);

-- PIN fica numa tabela própria, sem políticas: só as funções abaixo acessam
create table child_pins (
  child_id uuid primary key references children (id) on delete cascade,
  pin_hash text not null
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  title text not null,
  icon text not null,
  skill skill not null,
  steps jsonb not null default '[]'::jsonb,
  recurrence jsonb not null,
  period day_period not null,
  time time,
  confirmation confirmation_level not null default 'responsavel',
  pieces integer not null default 1 check (pieces >= 0),
  free_order boolean not null default false,
  choice_group text,
  created_at timestamptz not null default now()
);

create table task_completions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  task_id uuid not null references tasks (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  date date not null,
  status completion_status not null default 'aguardando',
  help_requested boolean not null default false,
  autonomy autonomy,
  approved_by uuid references guardians (id),
  approved_at timestamptz,
  unique (task_id, date)
);

create table rewards (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  title text not null,
  icon text not null,
  cost integer not null check (cost > 0),
  active boolean not null default true
);

create table redemptions (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  reward_id uuid not null references rewards (id),
  child_id uuid not null references children (id) on delete cascade,
  cost integer not null,
  status redemption_status not null default 'pendente',
  requested_at timestamptz not null default now(),
  decided_by uuid references guardians (id),
  decided_at timestamptz
);

create table school_events (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references families (id) on delete cascade,
  child_id uuid not null references children (id) on delete cascade,
  kind school_event_kind not null,
  title text not null,
  date date not null,
  time time
);

create index on tasks (child_id);
create index on task_completions (child_id, date);
create index on task_completions (family_id) where status = 'aguardando';
create index on school_events (child_id, date);

-- Família do usuário logado
create or replace function public.current_family_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select family_id from guardians where id = auth.uid()
$$;

-- RLS: um responsável só acessa linhas da própria família
alter table families enable row level security;
alter table guardians enable row level security;
alter table guardian_invites enable row level security;
alter table children enable row level security;
alter table tasks enable row level security;
alter table task_completions enable row level security;
alter table rewards enable row level security;
alter table redemptions enable row level security;
alter table school_events enable row level security;
alter table child_pins enable row level security; -- sem políticas de propósito

create policy "familia: ver a própria" on families
  for select using (id = public.current_family_id());
create policy "familia: editar a própria" on families
  for update using (id = public.current_family_id());

create policy "responsaveis: ver a família" on guardians
  for select using (family_id = public.current_family_id());
create policy "responsaveis: editar o próprio perfil" on guardians
  for update using (id = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['guardian_invites', 'children', 'tasks', 'task_completions', 'rewards', 'redemptions', 'school_events']
  loop
    execute format(
      'create policy "familia: acesso total" on %I for all using (family_id = public.current_family_id()) with check (family_id = public.current_family_id())',
      t
    );
  end loop;
end $$;

-- Cadastro: cria a família e o primeiro responsável
create or replace function public.create_family(family_name text, guardian_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare new_family uuid;
begin
  if exists (select 1 from guardians where id = auth.uid()) then
    raise exception 'Usuário já pertence a uma família';
  end if;
  insert into families (name) values (family_name) returning id into new_family;
  insert into guardians (id, family_id, name, email)
    values (auth.uid(), new_family, guardian_name, (select email from auth.users where id = auth.uid()));
  return new_family;
end $$;

-- Convite: o 2º responsável entra na família com as mesmas permissões
create or replace function public.accept_invite(invite_id uuid, guardian_name text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare inv guardian_invites;
begin
  select * into inv from guardian_invites
    where id = invite_id and accepted_at is null
      and lower(email) = lower((select email from auth.users where id = auth.uid()));
  if inv is null then
    raise exception 'Convite inválido';
  end if;
  insert into guardians (id, family_id, name, email)
    values (auth.uid(), inv.family_id, guardian_name, inv.email);
  update guardian_invites set accepted_at = now() where id = invite_id;
  return inv.family_id;
end $$;

-- PIN da criança: define e confere sem expor o hash ao cliente
create or replace function public.set_child_pin(child uuid, pin text)
returns void
language sql
security definer
set search_path = public, extensions
as $$
  insert into child_pins (child_id, pin_hash)
  select id, crypt(pin, gen_salt('bf')) from children
  where id = child and family_id = public.current_family_id()
  on conflict (child_id) do update set pin_hash = excluded.pin_hash;
$$;

create or replace function public.verify_child_pin(child uuid, pin text)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1 from child_pins p join children c on c.id = p.child_id
    where c.id = child and c.family_id = public.current_family_id() and p.pin_hash = crypt(pin, p.pin_hash)
  );
$$;

-- Realtime: fila de confirmação, pedidos de ajuda e trocas chegam na hora
alter publication supabase_realtime add table task_completions, redemptions;
