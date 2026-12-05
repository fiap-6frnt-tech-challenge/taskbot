import type { ChildId, LegacyTask, OccurrenceStatus, TaskOccurrence } from "../entities";
import { DomainError } from "../errors";
import type { OccurrenceExceptionRepository, OccurrenceRepository, TaskRepository } from "../ports";
import { occursOn } from "./dates";
import { occurrencesOn } from "./task-v2";

/** A execução chama esta guarda antes de alterar uma ocorrência em uma data específica. */
export function assertChildOccurrenceAction(input: {
  effectiveDate: string;
  today: string;
  status: OccurrenceStatus;
  action: "marcar_etapa" | "terminar" | "outra";
}): void {
  if (input.effectiveDate === input.today) return;
  if (input.effectiveDate < input.today && input.status === "em_andamento" &&
      (input.action === "marcar_etapa" || input.action === "terminar")) return;
  throw new DomainError("acao_nao_permitida", "Ação permitida apenas na ocorrência de hoje");
}

export interface OccurrenceAccess {
  tasksV2: TaskRepository;
  occurrences: OccurrenceRepository;
  exceptions: OccurrenceExceptionRepository;
}

/** Resolve a identidade prevista da ocorrência apresentada hoje à criança. */
export async function childOccurrenceToday(
  deps: Partial<OccurrenceAccess>, task: LegacyTask, childId: ChildId, today: string,
): Promise<{ date: string; occurrence?: TaskOccurrence }> {
  if (!deps.tasksV2 || !deps.occurrences || !deps.exceptions) {
    if (!occursOn(task, today)) throw new DomainError("acao_nao_permitida", "A tarefa não acontece hoje");
    return { date: today };
  }
  const current = await deps.tasksV2.findById(task.id);
  if (!current) throw new DomainError("nao_encontrado", "Tarefa não encontrada");
  const versions = await deps.tasksV2.listBySeries(current.seriesId);
  const [occurrences, exceptions] = await Promise.all([
    deps.occurrences.listByChild(childId), deps.exceptions.listByTaskIds(versions.map((version) => version.id)),
  ]);
  const day = occurrencesOn(childId, today, today, versions, occurrences, exceptions).find((item) => item.task.id === task.id);
  if (!day) throw new DomainError("acao_nao_permitida", "A tarefa não acontece hoje");
  return { date: day.date, ...(day.occurrence ? { occurrence: day.occurrence } : {}) };
}
