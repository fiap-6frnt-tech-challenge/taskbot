import type { ChildId, Task, TaskOccurrence } from "@taskbot/domain";
import type { Deps } from "@/infra/container";

export interface TarefaCarregada {
  task: Task;
  occurrence: TaskOccurrence | null;
}

/** A tarefa do dia como a criança a vê: com a mudança "só hoje" e a opção escolhida. Como no app (modules/tarefa/consulta.ts). */
export async function carregarTarefa(deps: Deps, taskId: string, date: string, childId: ChildId): Promise<TarefaCarregada | null> {
  const [task, occurrence, exception] = await Promise.all([
    deps.tasksV2.findById(taskId),
    deps.occurrences.findByTaskAndDate(taskId, date),
    deps.exceptions.findByTaskAndDate(taskId, date),
  ]);
  if (!task || task.childId !== childId || exception?.kind === "cancelada") return null;
  const atual = exception?.kind === "alterada" ? { ...task, ...exception.changes } : task;
  const escolhida = occurrence?.choice === undefined ? undefined : atual.choices?.[occurrence.choice];
  return { task: escolhida ? { ...atual, title: escolhida.title, icon: escolhida.icon } : atual, occurrence };
}
