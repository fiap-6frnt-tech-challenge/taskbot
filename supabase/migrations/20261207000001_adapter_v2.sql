-- Guardas usadas pelas portas de exceções do domínio.
create function public.save_exception_if_absent(task uuid, day date, new_day date default null)
returns boolean language plpgsql security definer set search_path = public
as $$
declare
  t tasks := private.guardian_task(task);
begin
  if exists (select 1 from occurrence_exceptions e where e.task_id = t.id and e.date = day) then
    return false;
  end if;
  if new_day is null then
    perform public.cancel_occurrence(task, day);
  else
    perform public.postpone_occurrence(task, day, new_day);
  end if;
  return true;
end $$;

create function public.restore_occurrence(task uuid, day date)
returns void language plpgsql security definer set search_path = public
as $$
declare
  t tasks := private.guardian_task(task);
  e occurrence_exceptions;
  o task_completions;
begin
  if day < private.family_today(t.family_id) then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'dia_passou'));
  end if;
  select * into e from occurrence_exceptions x where x.task_id = t.id and x.date = day;
  if e.id is null then return; end if;
  select * into o from task_completions x where x.task_id = t.id and x.date = day;
  if e.kind = 'alterada' or o.status in ('aguardando', 'feita') then
    perform private.fail('status_invalido');
  end if;
  delete from occurrence_exceptions where id = e.id;
  perform private.log(t.family_id, t.child_id, 'restaurar', 'occurrence_exceptions', e.id,
    jsonb_build_object('tarefa', t.title, 'data', day));
end $$;

-- Avançar reinicia o relógio da etapa; repetir um toque antigo não altera o tempo.
create or replace function public.advance_step(occurrence uuid, expected_step integer)
returns public.task_completions language plpgsql security definer set search_path = public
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
  if expected_step is null or expected_step < 0 or expected_step > o.step_index then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'etapa_invalida'));
  end if;
  if expected_step < o.step_index then return o; end if;
  if expected_step >= private.step_count(t, ref.changes) - 1 then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'ultima_etapa'));
  end if;
  update task_completions x set step_index = x.step_index + 1, elapsed_seconds = 0
   where x.id = o.id returning * into o;
  return o;
end $$;

-- Pedido de ajuda e tempo do relógio são gravados na mesma transação.
create function public.request_help_with_elapsed(task uuid default null, day date default null, step integer default null, elapsed integer default null)
returns public.task_completions language plpgsql security definer set search_path = public
as $$
declare
  o task_completions;
begin
  if elapsed is not null and elapsed < 0 then
    perform private.fail('dados_invalidos', jsonb_build_object('campos', array['elapsed']));
  end if;
  o := public.request_help(task, day, step);
  if o.id is not null and elapsed is not null then
    update task_completions x set elapsed_seconds = elapsed where x.id = o.id returning * into o;
  end if;
  return o;
end $$;

revoke all on function public.save_exception_if_absent(uuid, date, date) from public, anon;
revoke all on function public.restore_occurrence(uuid, date) from public, anon;
revoke all on function public.request_help_with_elapsed(uuid, date, integer, integer) from public, anon;
grant execute on function public.save_exception_if_absent(uuid, date, date) to authenticated;
grant execute on function public.restore_occurrence(uuid, date) to authenticated;
grant execute on function public.request_help_with_elapsed(uuid, date, integer, integer) to authenticated;
