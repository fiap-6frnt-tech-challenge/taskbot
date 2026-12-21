-- TaskBot · S3-03: exclusão de dados (LGPD, direito de eliminação)
--
-- Excluir é definitivo: nada vai para uma lixeira. O extrato e o histórico só crescem, mas o
-- gatilho private.reject_change aceita a cascata quando a criança ou a família some (S1-01).

-- Exclui o perfil da criança e tudo que é dela. No histórico da família fica só que um perfil
-- foi excluído, por quem e quando, sem nada que identifique a criança.
create function public.delete_child(child uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fam uuid := private.require_guardian();
  c public.children;
begin
  -- A mesma trava das outras RPCs: espera a ação da criança que já começou
  select * into c from public.children x where x.id = child for update;
  if c.id is null then
    perform private.fail('nao_encontrado');
  end if;
  if c.family_id <> fam then
    perform private.fail('fora_da_familia');
  end if;

  -- Os usuários anônimos das sessões dela; a cascata leva child_sessions
  delete from auth.users u
   where u.is_anonymous and u.id in (select s.auth_uid from public.child_sessions s where s.child_id = c.id);
  -- Estas duas seguram a tarefa (on delete restrict)
  delete from public.occurrence_exceptions x where x.child_id = c.id;
  delete from public.task_completions x where x.child_id = c.id;
  delete from public.children x where x.id = c.id;

  perform private.log(fam, null, 'excluir_perfil', 'children', null);
end $$;

-- Exclui a família inteira: crianças, rotina, histórico e as contas de todos os responsáveis
-- (e-mail, senha e consentimento ficam em auth.users). O argumento evita apagar por engano a
-- família de quem chama.
create function public.delete_family(family uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fam uuid := private.require_guardian();
  accounts uuid[];
begin
  if family is null then
    perform private.fail('nao_encontrado');
  end if;
  if family <> fam then
    perform private.fail('fora_da_familia');
  end if;
  -- Trava a família: um convite aceito agora espera e falha, em vez de deixar uma conta para trás
  perform 1 from public.families f where f.id = fam for update;
  perform private.lock_children(array(select c.id from public.children c where c.family_id = fam));

  select array_agg(x.id) into accounts from (
    select g.id from public.guardians g where g.family_id = fam
    union
    select s.auth_uid from public.child_sessions s where s.family_id = fam
  ) x;

  delete from public.occurrence_exceptions x where x.family_id = fam;
  delete from public.task_completions x where x.family_id = fam;
  delete from public.redemptions x where x.family_id = fam;
  delete from public.families f where f.id = fam;
  -- Por último: o histórico aponta para o responsável e já saiu com a família
  delete from auth.users u where u.id = any(accounts);
end $$;

revoke execute on function public.delete_child(uuid), public.delete_family(uuid) from public, anon;
grant execute on function public.delete_child(uuid), public.delete_family(uuid) to authenticated;

-- As views só servem para leitura
revoke insert, update, delete, truncate, references, trigger on public.child_balances, public.child_skill_xp from authenticated;
