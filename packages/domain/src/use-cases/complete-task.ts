import type { ChildId, LegacyTaskCompletion, TaskId } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, LegacyCompletionRepository, FamilyRepository, GuardianNotifier, IdGenerator, LegacyTaskRepository } from "../ports";
import { applyApproval } from "./approve-completion";
import { childOccurrenceToday, type OccurrenceAccess } from "./occurrence-date";

export interface CompleteTaskDeps extends Partial<OccurrenceAccess> {
  tasks: LegacyTaskRepository;
  completions: LegacyCompletionRepository;
  children: ChildRepository;
  families: FamilyRepository;
  notifier: GuardianNotifier;
  clock: Clock;
  ids: IdGenerator;
}

/**
 * A criança conclui uma tarefa. Se a confirmação é automática, já conta como
 * "fez sozinho" (ou "com ajuda", se pediu ajuda); senão vai para a fila dos pais.
 */
export async function completeTask(deps: CompleteTaskDeps, input: { childId: ChildId; taskId: TaskId }): Promise<LegacyTaskCompletion> {
  const task = await deps.tasks.findById(input.taskId);
  if (!task || task.childId !== input.childId) throw new DomainError("nao_encontrado", "Tarefa não encontrada");

  const family = await deps.families.findById(task.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const today = deps.clock.today(family.timezone);
  const { date, occurrence } = await childOccurrenceToday(deps, task, input.childId, today);
  const existing = await deps.completions.findByTaskAndDate(task.id, date);
  if (existing?.status === "feita") return existing;

  const completion: LegacyTaskCompletion = existing ?? occurrence ?? {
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
    const approved: LegacyTaskCompletion = { ...completion, status: "feita", autonomy, approvedAt: deps.clock.now() };
    await deps.children.save(applyApproval(child, task, autonomy));
    await deps.completions.save(approved);
    return approved;
  }

  const submitted: LegacyTaskCompletion = { ...completion, status: "aguardando" };
  await deps.completions.save(submitted);
  await deps.notifier.awaitingConfirmation({ familyId: task.familyId, completionId: submitted.id });
  return submitted;
}
