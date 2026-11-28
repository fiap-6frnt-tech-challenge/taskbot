import { ageOn, interfaceModeForAge, type Child, type ChildId, type DayPeriod, type InterfaceMode, type SchoolEvent, type Task, type TaskCompletion } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, CompletionRepository, SchoolEventRepository, TaskRepository } from "../ports";
import { occursOn, toIsoDate } from "./dates";

export interface MyDayDeps {
  children: ChildRepository;
  tasks: TaskRepository;
  completions: CompletionRepository;
  schoolEvents: SchoolEventRepository;
  clock: Clock;
}

export interface MyDayItem {
  task: Task;
  completion?: TaskCompletion;
}

export interface MyDay {
  child: Child;
  mode: InterfaceMode;
  date: string;
  periods: Record<DayPeriod, MyDayItem[]>;
  /** Uma atividade em destaque: a primeira ainda não feita. */
  highlight?: MyDayItem;
  schoolEvents: SchoolEvent[];
}

export function resolveInterfaceMode(child: Child, today: Date): InterfaceMode {
  return child.interfaceOverride ?? interfaceModeForAge(ageOn(child.birthDate, today));
}

/** Meu dia: linha do tempo manhã/tarde/noite com a agenda escolar. */
export async function getMyDay(deps: MyDayDeps, input: { childId: ChildId }): Promise<MyDay> {
  const child = await deps.children.findById(input.childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");

  const now = deps.clock.now();
  const date = toIsoDate(now);
  const [tasks, completions, schoolEvents] = await Promise.all([
    deps.tasks.listByChild(child.id),
    deps.completions.listByChildBetween(child.id, date, date),
    deps.schoolEvents.listByChildBetween(child.id, date, date),
  ]);

  const periods: Record<DayPeriod, MyDayItem[]> = { manha: [], tarde: [], noite: [] };
  for (const task of tasks.filter((t) => occursOn(t, date))) {
    const completion = completions.find((c) => c.taskId === task.id);
    periods[task.period].push(completion ? { task, completion } : { task });
  }
  for (const items of Object.values(periods)) items.sort((a, b) => (a.task.time ?? "").localeCompare(b.task.time ?? ""));

  const highlight = [...periods.manha, ...periods.tarde, ...periods.noite].find((i) => !i.completion);
  return {
    child,
    mode: resolveInterfaceMode(child, now),
    date,
    periods,
    ...(highlight ? { highlight } : {}),
    schoolEvents,
  };
}
