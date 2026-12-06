import type { ChildId, LegacyTaskCompletion, TaskId } from "../entities";
import { DomainError } from "../errors";
import type { Clock, LegacyCompletionRepository, FamilyRepository, GuardianNotifier, IdGenerator, LegacyTaskRepository } from "../ports";
import { childOccurrenceToday, type OccurrenceAccess } from "./occurrence-date";

export interface RequestHelpDeps extends Partial<OccurrenceAccess> {
  tasks: LegacyTaskRepository;
  families: FamilyRepository;
  completions: LegacyCompletionRepository;
  notifier: GuardianNotifier;
  clock: Clock;
  ids: IdGenerator;
}

/**
 * "Preciso de ajuda": avisa o responsável e a tarefa continua valendo.
 * Nunca é registrada como falha.
 */
export async function requestHelp(deps: RequestHelpDeps, input: { childId: ChildId; taskId: TaskId }): Promise<LegacyTaskCompletion> {
  const task = await deps.tasks.findById(input.taskId);
  if (!task || task.childId !== input.childId) throw new DomainError("nao_encontrado", "Tarefa não encontrada");

  const family = await deps.families.findById(task.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const today = deps.clock.today(family.timezone);
  const { date, occurrence } = await childOccurrenceToday(deps, task, input.childId, today);
  const existing = await deps.completions.findByTaskAndDate(task.id, date);
  const completion: LegacyTaskCompletion = existing
    ? { ...existing, helpRequested: true }
    : occurrence
      ? { ...occurrence, helpRequested: true }
      : { id: deps.ids.next(), taskId: task.id, childId: task.childId, date, status: "aguardando", helpRequested: true };

  await deps.completions.save(completion);
  await deps.notifier.helpRequested({ familyId: task.familyId, childId: task.childId, taskId: task.id });
  return completion;
}
