import type { ChildId, TaskCompletion, TaskId } from "../entities";
import { DomainError } from "../errors";
import type { Clock, CompletionRepository, GuardianNotifier, IdGenerator, TaskRepository } from "../ports";
import { toIsoDate } from "./dates";

export interface RequestHelpDeps {
  tasks: TaskRepository;
  completions: CompletionRepository;
  notifier: GuardianNotifier;
  clock: Clock;
  ids: IdGenerator;
}

/**
 * "Preciso de ajuda": avisa o responsável e a tarefa continua valendo.
 * Nunca é registrada como falha.
 */
export async function requestHelp(deps: RequestHelpDeps, input: { childId: ChildId; taskId: TaskId }): Promise<TaskCompletion> {
  const task = await deps.tasks.findById(input.taskId);
  if (!task || task.childId !== input.childId) throw new DomainError("nao_encontrado", "Tarefa não encontrada");

  const date = toIsoDate(deps.clock.now());
  const existing = await deps.completions.findByTaskAndDate(task.id, date);
  const completion: TaskCompletion = existing
    ? { ...existing, helpRequested: true }
    : { id: deps.ids.next(), taskId: task.id, childId: task.childId, date, status: "aguardando", helpRequested: true };

  await deps.completions.save(completion);
  await deps.notifier.helpRequested({ familyId: task.familyId, childId: task.childId, taskId: task.id });
  return completion;
}
