import type { ChildId, FamilyRepository, OccurrenceExceptionRepository, OccurrenceRepository, Task, TaskOccurrence, TaskRepository } from '@taskbot/domain';

export type TarefaCarregada = { task: Task; occurrence: TaskOccurrence | null; effectiveDate: string; timezone: string };
type ConsultaDeps = { tasksV2: TaskRepository; occurrences: OccurrenceRepository; exceptions: OccurrenceExceptionRepository; families: FamilyRepository };

/** Mantém a versão e a data previstas, inclusive quando a ocorrência foi adiada. */
export async function carregarTarefa(deps: ConsultaDeps, taskId: string, date: string, childId: ChildId): Promise<TarefaCarregada> {
  const [task, occurrence, exception] = await Promise.all([
    deps.tasksV2.findById(taskId),
    deps.occurrences.findByTaskAndDate(taskId, date),
    deps.exceptions.findByTaskAndDate(taskId, date),
  ]);
  if (!task || task.childId !== childId || exception?.kind === 'cancelada') throw new Error('Tarefa indisponível');
  const family = await deps.families.findById(task.familyId);
  if (!family) throw new Error('Família indisponível');
  const atual = exception?.kind === 'alterada' ? { ...task, ...exception.changes } : task;
  const choice = occurrence?.choice;
  const escolhida = choice === undefined ? undefined : atual.choices?.[choice];
  return {
    task: escolhida ? { ...atual, title: escolhida.title, icon: escolhida.icon } : atual,
    occurrence,
    effectiveDate: exception?.kind === 'adiada' && exception.postponedTo ? exception.postponedTo : date,
    timezone: family.timezone,
  };
}
