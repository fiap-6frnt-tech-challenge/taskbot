-- Alerta de pendência ("aguarda confirmação", "pediu uma troca") fica visto quando a pendência acaba:
-- a tarefa saiu de Aguardando (aprovada, em lote ou não, ou "revisar juntos") ou a troca foi decidida ou cancelada.
-- Sem isso, a tela Alertas e o contador do menu mostravam como novo o que já tinha sido resolvido.
create function private.close_pending_alert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.alerts
     set read_at = now()
   where kind = tg_argv[0]::public.alert_kind and ref_id = new.id::text and read_at is null;
  return null;
end $$;

revoke all on function private.close_pending_alert() from public, anon, authenticated;

create trigger task_completions_close_alert after update of status on task_completions
  for each row when (old.status = 'aguardando' and new.status <> 'aguardando')
  execute function private.close_pending_alert('aguardando');

create trigger redemptions_close_alert after update of status on redemptions
  for each row when (old.status = 'aguardando' and new.status <> 'aguardando')
  execute function private.close_pending_alert('troca');

-- Os que já ficaram para trás
update alerts a
   set read_at = now()
 where a.read_at is null
   and ((a.kind = 'aguardando' and exists (select 1 from task_completions c where c.id::text = a.ref_id and c.status <> 'aguardando'))
     or (a.kind = 'troca' and exists (select 1 from redemptions r where r.id::text = a.ref_id and r.status <> 'aguardando')));
