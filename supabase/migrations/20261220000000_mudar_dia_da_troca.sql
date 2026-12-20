-- TaskBot · mudar o dia combinado de uma troca (S3-05)
-- Na troca combinada, qualquer responsável da família muda o dia (ou tira o dia) sem mudar o estado.

create function public.reschedule_redemption(redemption uuid, scheduled date default null)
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
  perform private.lock_children(array[rd.child_id]);
  select * into rd from redemptions x where x.id = redemption;

  if rd.status <> 'combinada' then
    perform private.fail_status('redemptions', rd.id, rd.status::text);
  end if;
  if rd.scheduled_for is not distinct from scheduled then
    return rd;
  end if;

  update redemptions x set scheduled_for = scheduled
   where x.id = rd.id and x.status = 'combinada'
  returning * into rd;
  perform private.log(rd.family_id, rd.child_id, 'mudar_dia_troca', 'redemptions', rd.id,
    jsonb_build_object('dia', rd.scheduled_for));
  return rd;
end $$;

revoke execute on function public.reschedule_redemption(uuid, date) from public, anon;
grant execute on function public.reschedule_redemption(uuid, date) to authenticated;
