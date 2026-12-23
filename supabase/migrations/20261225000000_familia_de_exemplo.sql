-- TaskBot · S3-01: família de exemplo para conhecer o app e para o avaliador
--
-- Fica no banco, e não nos casos de uso, porque ninguém pode gravar execução de dias passados: nem o
-- responsável, nem a criança. Aqui o passado só nasce junto com as crianças de exemplo.

-- O que é de exemplo em cada família. Sem isto, restaurar teria de adivinhar pelo nome.
create table private.example_items (
  family_id uuid not null references public.families (id) on delete cascade,
  key text not null,
  id uuid not null,
  primary key (family_id, key)
);
revoke all on private.example_items from public, anon, authenticated;

-- As tarefas de uma criança nos últimos 14 dias, com peças, pontos e histórico nas datas certas.
create function private.example_history(kid uuid, today date, actor uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  tz text;
  t record;
  o public.task_completions;
  level public.autonomy;
  done timestamptz;
  ago integer;
begin
  select f.timezone into tz from public.children c join public.families f on f.id = c.family_id where c.id = kid;

  for t in
    select x.*, d::date as day, row_number() over (partition by d order by x.time) as pos
      from public.tasks x
     cross join generate_series(today - 14, today - 1, interval '1 day') d
     where x.child_id = kid and private.occurs_on(x, d::date)
     order by d, x.time
  loop
    ago := today - t.day;
    -- Uma falha de vez em quando: rotina de verdade não é perfeita
    continue when (ago * 3 + t.pos * 5) % 7 = 0;
    done := (t.day + t.time + interval '20 minutes') at time zone tz;

    -- As duas de ontem à noite ficam na fila de confirmação
    if ago = 1 and t.period = 'noite' and t.confirmation = 'responsavel' then
      insert into public.task_completions (family_id, task_id, child_id, date, status, choice, step_index, elapsed_seconds, started_at, submitted_at)
      values (t.family_id, t.id, kid, t.day, 'aguardando', case when t.choices is not null then 0 end,
              jsonb_array_length(t.steps), 900, done - interval '15 minutes', done)
      returning * into o;
      insert into public.alerts (family_id, child_id, kind, ref_id, data, created_at)
      values (t.family_id, kid, 'aguardando', o.id::text, jsonb_build_object('titulo', o.title), done);
      continue;
    end if;

    -- A autonomia cresce com os dias
    level := case when ago > 10 then 'com_ajuda' when ago > 5 then 'com_lembrete' else 'sozinho' end;
    insert into public.task_completions (family_id, task_id, child_id, date, status, autonomy, xp, approval_seq, choice,
      step_index, elapsed_seconds, started_at, submitted_at, approved_at, approved_by)
    values (t.family_id, t.id, kid, t.day, 'feita', level, private.xp_for(level), 1, case when t.choices is not null then ago % 3 end,
      jsonb_array_length(t.steps), 900, done - interval '15 minutes', done, done,
      case when t.confirmation = 'responsavel' then actor end)
    returning * into o;
    insert into public.piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_by, created_at)
    values (o.family_id, kid, o.pieces, 'tarefa', o.id::text, 1, o.approved_by, done);
    if o.approved_by is not null then
      insert into public.activity_log (family_id, child_id, actor_guardian_id, action, entity, entity_id, data, created_at)
      values (o.family_id, kid, actor, 'aprovar', 'task_completions', o.id,
              jsonb_build_object('autonomia', level, 'pecas', o.pieces, 'pontos', o.xp), done);
    end if;
  end loop;

  -- O bônus da semana sai no 5º dia com tarefa feita, com a mesma chave de settle_bonus
  insert into public.piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_at)
  select c.family_id, kid, 5, 'bonus', kid::text || ':' || w.monday::text, 1, (w.day + time '21:00') at time zone tz
    from (select d.day, private.monday(d.day) as monday,
                 row_number() over (partition by private.monday(d.day) order by d.day) as n
            from private.done_days(kid) d) w
    join public.children c on c.id = kid
   where w.n = 5;

  -- Já vistas: a criança não abre o app com uma fila de comemorações
  perform private.award_achievements(kid);
  update public.achievements a set earned_at = now() - interval '1 day', seen_at = now() - interval '1 day' where a.child_id = kid;
end $$;

-- Cria a família de exemplo, ou devolve Lia e Theo ao começo se ela já existe. A conta sem família
-- ganha a Família Souza na mesma transação. Outras crianças e recompensas da família não mudam.
create function public.load_example_family(guardian_name text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  fam uuid;
  today date;
  tz text;
  lia uuid := gen_random_uuid();
  theo uuid := gen_random_uuid();
  movie uuid;
  cooking uuid;
  park uuid;
  rd uuid;
  old uuid;
begin
  if me is not null and not public.is_guardian() then
    perform public.create_family('Família Souza', guardian_name);
  end if;
  fam := private.require_guardian();
  -- Dois toques seguidos: o segundo espera e refaz, sem duplicar
  select f.timezone into tz from public.families f where f.id = fam for update;
  today := private.family_today(fam);

  for old in
    select e.id from private.example_items e join public.children c on c.id = e.id where e.family_id = fam and e.key in ('lia', 'theo')
  loop
    perform public.delete_child(old);
  end loop;

  insert into public.children (id, family_id, name, birth_date, robot_name, robot_color, school_year) values
    (lia, fam, 'Lia', '2018-04-12', 'Faísca', 'rosa', '3º ano · Fund. I'),
    (theo, fam, 'Theo', '2013-09-02', 'T-14', 'aqua', '8º ano · Fund. II');
  -- O mesmo PIN do modo demonstração. Só vale em um aparelho com a conta do responsável aberta.
  perform public.set_child_pin(lia, '1234');
  perform public.set_child_pin(theo, '1234');

  insert into public.tasks (family_id, child_id, title, icon, skill, steps, recurrence, period, time, confirmation, pieces, choices, starts_on) values
    (fam, lia, 'Escovar os dentes', 'escovaDeDentes', 'autocuidado',
      '[{"title": "Pasta na escova"}, {"title": "Escovar", "durationSeconds": 120}, {"title": "Enxaguar"}]',
      '{"kind": "diaria"}', 'manha', '07:10', 'automatica', 1, null, today - 14),
    (fam, lia, 'Atividade da noite', 'estrela', 'casa', '[]', '{"kind": "diaria"}', 'noite', '19:00', 'responsavel', 3,
      '[{"title": "Montar quebra-cabeça", "icon": "quebraCabeca"}, {"title": "Desenhar uma invenção", "icon": "lapis"}, {"title": "Ajudar no jantar", "icon": "frigideira"}]',
      today - 14),
    (fam, lia, 'Arrumar a mochila', 'mochila', 'organizacao',
      '[{"title": "Conferir o horário"}, {"title": "Guardar cadernos"}, {"title": "Fechar o zíper"}]',
      '{"kind": "semanal", "weekdays": [1, 2, 3, 4, 5]}', 'noite', '19:30', 'responsavel', 3, null, today - 14),
    (fam, theo, 'Arrumar a cama', 'cama', 'organizacao', '[]', '{"kind": "diaria"}', 'manha', '07:00', 'automatica', 1, null, today - 14),
    (fam, theo, 'Revisão de Matemática', 'livro', 'estudos',
      '[{"title": "Ler o resumo"}, {"title": "Resolver 5 exercícios", "durationSeconds": 1200}, {"title": "Conferir as respostas"}]',
      '{"kind": "semanal", "weekdays": [1, 2, 3, 4, 5]}', 'tarde', '16:30', 'responsavel', 5, null, today - 14),
    (fam, theo, 'Lavar a louça', 'louca', 'casa', '[]', '{"kind": "diaria"}', 'noite', '20:00', 'responsavel', 3, null, today - 14);

  insert into public.school_events (family_id, child_id, kind, title, date) values
    (fam, theo, 'prova', 'Prova de Matemática', today + 2),
    (fam, lia, 'entrega', 'Cartaz de Ciências', today + 4);

  -- As recompensas voltam ao valor original em vez de sair: outra criança pode ter trocas nelas
  select e.id into movie from private.example_items e where e.family_id = fam and e.key = 'filme';
  select e.id into cooking from private.example_items e where e.family_id = fam and e.key = 'cozinhar';
  select e.id into park from private.example_items e where e.family_id = fam and e.key = 'parque';
  movie := coalesce(movie, gen_random_uuid());
  cooking := coalesce(cooking, gen_random_uuid());
  park := coalesce(park, gen_random_uuid());
  insert into public.rewards (id, family_id, title, icon, cost, family_seal) values
    (movie, fam, 'Escolher o filme da sexta', 'ingresso', 10, false),
    (cooking, fam, 'Cozinhar juntos', 'frigideira', 35, true),
    (park, fam, 'Passeio no parque', 'planta', 50, false)
  on conflict (id) do update
    set title = excluded.title, icon = excluded.icon, cost = excluded.cost, family_seal = excluded.family_seal, archived_at = null;

  insert into private.example_items (family_id, key, id) values
    (fam, 'lia', lia), (fam, 'theo', theo), (fam, 'filme', movie), (fam, 'cozinhar', cooking), (fam, 'parque', park)
  on conflict (family_id, key) do update set id = excluded.id;

  perform private.example_history(lia, today, me);
  perform private.example_history(theo, today, me);

  -- Uma troca já realizada e um pedido esperando resposta
  insert into public.redemptions (family_id, reward_id, child_id, cost, status, requested_at, decided_by, decided_at, scheduled_for, completed_at)
  values (fam, cooking, theo, 35, 'realizada', (today - 4 + time '18:00') at time zone tz, me,
          (today - 3 + time '21:30') at time zone tz, today - 2, (today - 2 + time '20:30') at time zone tz)
  returning id into rd;
  insert into public.piece_ledger (family_id, child_id, amount, kind, ref_id, seq, created_by, created_at)
  values (fam, theo, -35, 'troca', rd::text, 1, me, (today - 3 + time '21:30') at time zone tz);
  insert into public.redemptions (family_id, reward_id, child_id, cost, requested_at)
  values (fam, movie, lia, 10, (today - 1 + time '20:00') at time zone tz)
  returning id into rd;
  insert into public.alerts (family_id, child_id, kind, ref_id, data, created_at)
  values (fam, lia, 'troca', rd::text, jsonb_build_object('titulo', 'Escolher o filme da sexta', 'custo', 10), (today - 1 + time '20:00') at time zone tz);

  perform private.log(fam, null, 'carregar_exemplo', 'families', fam);
end $$;

-- As crianças de exemplo que ainda estão na família de quem chama. Nulo se o exemplo nunca foi carregado.
create function public.example_children()
returns uuid[]
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  fam uuid := private.require_guardian();
begin
  return (select coalesce(array_agg(c.id) filter (where c.id is not null), '{}')
            from private.example_items e
            left join public.children c on c.id = e.id
           where e.family_id = fam and e.key in ('lia', 'theo')
          having count(*) > 0);
end $$;

revoke execute on function private.example_history(uuid, date, uuid) from public, anon, authenticated;
revoke execute on function public.load_example_family(text), public.example_children() from public, anon;
grant execute on function public.load_example_family(text), public.example_children() to authenticated;
