-- A porta do domínio insere a alteração uma vez, com guarda de versão e de ocorrência.
-- A trava de guardian_task é compartilhada com as demais operações da criança.
create function public.save_today_exception_if_absent(
  task uuid, day date, expected_version integer, changes jsonb
)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare
  t tasks := private.guardian_task(task);
begin
  perform private.check_version(t, expected_version);
  if day is distinct from private.family_today(t.family_id) then
    perform private.fail('acao_nao_permitida', jsonb_build_object('motivo', 'fora_do_dia'));
  end if;
  if exists (select 1 from occurrence_exceptions e where e.task_id = t.id and e.date = day)
     or exists (select 1 from task_completions o where o.task_id = t.id and o.date = day) then
    return false;
  end if;
  perform public.update_task(task, expected_version, changes, 'so_hoje');
  return true;
end $$;

revoke all on function public.save_today_exception_if_absent(uuid, date, integer, jsonb) from public, anon;
grant execute on function public.save_today_exception_if_absent(uuid, date, integer, jsonb) to authenticated;
