import { ageOn, interfaceModeForAge, type Child, type ChildId, type DayPeriod, type DaySituation, type InterfaceMode, type SchoolEvent, type LegacyTask, type LegacyTaskCompletion, type TaskOccurrence } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, LegacyCompletionRepository, FamilyRepository, SchoolEventRepository, LegacyTaskRepository } from "../ports";
import { fromIsoDate, occursOn } from "./dates";
import { getMyDayV2, type ViewDeps } from "./occurrence-views";

export interface LegacyMyDayDeps {
  children: ChildRepository;
  families: FamilyRepository;
  tasks: LegacyTaskRepository;
  completions: LegacyCompletionRepository;
  schoolEvents: SchoolEventRepository;
  clock: Clock;
}

export type MyDayDeps = LegacyMyDayDeps | (ViewDeps & { families: FamilyRepository });

export interface MyDayItem {
  task: LegacyTask;
  completion?: LegacyTaskCompletion;
  occurrence?: TaskOccurrence;
  date?: string;
  effectiveDate?: string;
  situation?: DaySituation;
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

  const family = await deps.families.findById(child.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  if ("tasksV2" in deps) {
    const day = await getMyDayV2(deps, { childId: child.id });
    const convert = (item: (typeof day.periods.manha)[number]): MyDayItem => {
      const completion = item.occurrence;
      return completion && (completion.status === "feita" || completion.status === "aguardando")
        ? { ...item, completion: { ...completion, status: completion.status } }
        : { ...item };
    };
    return {
      ...day,
      periods: { manha: day.periods.manha.map(convert), tarde: day.periods.tarde.map(convert), noite: day.periods.noite.map(convert) },
      ...(day.highlight ? { highlight: convert(day.highlight) } : {}),
    };
  }
  const date = deps.clock.today(family.timezone);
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
  for (const items of Object.values(periods)) items.sort((a, b) => {
    if (!a.task.time) return b.task.time ? 1 : 0;
    if (!b.task.time) return -1;
    return a.task.time.localeCompare(b.task.time);
  });

  const highlight = [...periods.manha, ...periods.tarde, ...periods.noite].find((i) => !i.completion);
  return {
    child,
    mode: resolveInterfaceMode(child, fromIsoDate(date)),
    date,
    periods,
    ...(highlight ? { highlight } : {}),
    schoolEvents,
  };
}
