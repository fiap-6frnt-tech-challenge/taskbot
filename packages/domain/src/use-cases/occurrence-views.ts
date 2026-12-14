import { ageOn, compareSchoolEvents, interfaceModeForAge, type ChildId, type DayPeriod, type FamilyId, type Task, type TaskId } from "../entities";
import { DomainError } from "../errors";
import type { DayOrderRepository, SchoolEventRepository } from "../ports";
import { addDays, fromIsoDate, weekdayOn } from "./dates";
import { occurrencesOn, type DayOccurrence, type TaskV2Deps } from "./task-v2";

const SCHOOL_DAYS_AHEAD = 6;

export type ViewDeps = Pick<TaskV2Deps, "children" | "families" | "tasksV2" | "occurrences" | "exceptions" | "clock"> & { schoolEvents: SchoolEventRepository; dayOrders: DayOrderRepository };

/** Ordem escolhida pela criança: as tarefas de ordem livre trocam de lugar só entre si; as outras não saem do lugar. */
export function applyDayOrder<T extends { task: Task }>(items: T[], order: TaskId[]): T[] {
  const position = (item: T) => {
    const index = order.indexOf(item.task.id);
    return index < 0 ? Number.MAX_SAFE_INTEGER : index;
  };
  const free = items.filter((item) => item.task.freeOrder).sort((a, b) => position(a) - position(b));
  let index = 0;
  return items.map((item) => (item.task.freeOrder ? free[index++]! : item));
}

export async function loadChildRoutine(deps: Pick<ViewDeps, "tasksV2" | "occurrences" | "exceptions">, childId: ChildId) {
  const assigned = await deps.tasksV2.listByChild(childId);
  const versions = await Promise.all([...new Set(assigned.map((t) => t.seriesId))].map((id) => deps.tasksV2.listBySeries(id)));
  const tasks = versions.flat();
  const [occurrences, exceptions] = await Promise.all([
    deps.occurrences.listByChild(childId), deps.exceptions.listByTaskIds(tasks.map((t) => t.id)),
  ]);
  return { tasks, occurrences, exceptions };
}

export async function getMyDayV2(deps: ViewDeps, input: { childId: ChildId }) {
  const child = await deps.children.findById(input.childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  const family = await deps.families.findById(child.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const date = deps.clock.today(family.timezone);
  const [data, schoolEvents] = await Promise.all([
    loadChildRoutine(deps, child.id), deps.schoolEvents.listByChildBetween(child.id, date, addDays(date, SCHOOL_DAYS_AHEAD)),
  ]);
  const periods: Record<DayPeriod, DayOccurrence[]> = { manha: [], tarde: [], noite: [] };
  for (const item of occurrencesOn(child.id, date, date, data.tasks, data.occurrences, data.exceptions)) periods[item.task.period].push(item);
  for (const items of Object.values(periods)) items.sort((a, b) => {
    if (!a.task.time) return b.task.time ? 1 : 0;
    if (!b.task.time) return -1;
    return a.task.time.localeCompare(b.task.time);
  });
  for (const period of ["manha", "tarde", "noite"] as const) {
    const order = await deps.dayOrders.find(child.id, date, period);
    if (order) periods[period] = applyDayOrder(periods[period], order);
    for (const item of periods[period]) {
      if (item.task.choices) {
        const choice = item.occurrence?.choice;
        item.task = choice === undefined
          ? { ...item.task, title: "Eu escolho!" }
          : { ...item.task, title: item.task.choices[choice].title, icon: item.task.choices[choice].icon };
      }
    }
  }
  const highlight = [...periods.manha, ...periods.tarde, ...periods.noite].find((item) => item.situation !== "feita" && item.situation !== "aguardando");
  return { child, mode: child.interfaceOverride ?? interfaceModeForAge(ageOn(child.birthDate, fromIsoDate(date))), date, periods, ...(highlight ? { highlight } : {}), schoolEvents: schoolEvents.sort(compareSchoolEvents) };
}

export async function getWeekBoardV2(deps: ViewDeps, input: { familyId: FamilyId }) {
  const family = await deps.families.findById(input.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const today = deps.clock.today(family.timezone);
  const weekday = weekdayOn(today);
  const monday = addDays(today, weekday === 0 ? -6 : 1 - weekday);
  const sunday = addDays(monday, 6);
  const children = await deps.children.listByFamily(input.familyId);
  return Promise.all(children.map(async (child) => {
    const [data, schoolEvents] = await Promise.all([
      loadChildRoutine(deps, child.id), deps.schoolEvents.listByChildBetween(child.id, monday, sunday),
    ]);
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = addDays(monday, i);
      const count = { date, feito: 0, aguardando: 0, pendente: 0, naoRealizada: 0 };
      for (const item of occurrencesOn(child.id, date, today, data.tasks, data.occurrences, data.exceptions)) {
        if (item.situation === "feita") count.feito++;
        else if (item.situation === "aguardando") count.aguardando++;
        else if (item.situation === "nao_realizada") count.naoRealizada++;
        else count.pendente++;
      }
      return count;
    });
    return { childId: child.id, name: child.name, robotColor: child.robotColor, days, schoolEvents: schoolEvents.sort(compareSchoolEvents), today };
  }));
}
