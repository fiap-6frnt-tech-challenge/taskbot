import type { ChildId, TaskCompletion, TaskId } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, CompletionRepository, GuardianNotifier, IdGenerator, TaskRepository } from "../ports";
import { applyApproval } from "./approve-completion";
import { toIsoDate } from "./dates";

export interface CompleteTaskDeps {
  tasks: TaskRepository;
  completions: CompletionRepository;
  children: ChildRepository;
  notifier: GuardianNotifier;
  clock: Clock;
  ids: IdGenerator;
}

/**
 * A criança conclui uma tarefa. Se a confirmação é automática, já conta como
 * "fez sozinho" (ou "com ajuda", se pediu ajuda); senão vai para a fila dos pais.
 */
export async function completeTask(deps: CompleteTaskDeps, input: { childId: ChildId; taskId: TaskId }): Promise<TaskCompletion> {
  const task = await deps.tasks.findById(input.taskId);
  if (!task || task.childId !== input.childId) throw new DomainError("nao_encontrado", "Tarefa não encontrada");

  const date = toIsoDate(deps.clock.now());
  const existing = await deps.completions.findByTaskAndDate(task.id, date);
  if (existing?.status === "aprovada") return existing;

  const completion: TaskCompletion = existing ?? {
    id: deps.ids.next(),
    taskId: task.id,
    childId: task.childId,
    date,
    status: "aguardando",
    helpRequested: false,
  };

  if (task.confirmation === "automatica") {
    const child = await deps.children.findById(task.childId);
    if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
    const autonomy = completion.helpRequested ? "com_ajuda" : "sozinho";
    const approved: TaskCompletion = { ...completion, status: "aprovada", autonomy, approvedAt: deps.clock.now() };
    await deps.children.save(applyApproval(child, task, autonomy));
    await deps.completions.save(approved);
    return approved;
  }

  await deps.completions.save(completion);
  await deps.notifier.awaitingConfirmation({ familyId: task.familyId, completionId: completion.id });
  return completion;
}
