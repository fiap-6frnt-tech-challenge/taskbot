-- TaskBot · remove as colunas do adaptador v1, que o S1-01 manteve até o S1-03
--
-- O saldo e os pontos vêm de child_balances e child_skill_xp, o "Eu escolho" usa
-- tasks.choices e o arquivamento usa rewards.archived_at.

drop trigger children_activity_log on children;
create trigger children_activity_log after insert or update on children
  for each row when (current_user = 'authenticated')
  execute function private.log_direct_write();

alter table children drop column pieces, drop column skill_xp;
alter table tasks drop column choice_group;
alter table rewards drop column active;
