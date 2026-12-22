-- O projeto hospedado pode não conceder privilégios de tabela automaticamente.
-- A RLS continua restringindo cada operação à família e ao papel da sessão.
grant select on public.families, public.guardians, public.guardian_invites,
  public.children, public.tasks, public.task_completions, public.occurrence_exceptions,
  public.day_orders, public.piece_ledger, public.rewards, public.redemptions,
  public.school_events, public.achievements, public.activity_log, public.alerts,
  public.child_balances, public.child_skill_xp to authenticated;

grant insert on public.children, public.tasks to authenticated;
grant insert, update on public.rewards to authenticated;
grant insert, update, delete on public.school_events to authenticated;
