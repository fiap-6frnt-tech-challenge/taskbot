import { ageOn, interfaceModeForAge, type ChildId, type DayPeriod, type FamilyId, type SchoolEvent } from "../entities";
import { DomainError } from "../errors";
import type { SchoolEventRepository } from "../ports";
import { addDays, fromIsoDate, weekdayOn } from "./dates";
import { occurrencesOn, type DayOccurrence, type TaskV2Deps } from "./task-v2";

export type ViewDeps = Pick<TaskV2Deps, "children" | "families" | "tasksV2" | "occurrences" | "exceptions" | "clock"> & { schoolEvents: SchoolEventRepository };

async function loadChild(deps: ViewDeps, childId: ChildId) {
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
    loadChild(deps, child.id), deps.schoolEvents.listByChildBetween(child.id, date, date),
  ]);
  const periods: Record<DayPeriod, DayOccurrence[]> = { manha: [], tarde: [], noite: [] };
  for (const item of occurrencesOn(child.id, date, date, data.tasks, data.occurrences, data.exceptions)) periods[item.task.period].push(item);
  for (const items of Object.values(periods)) items.sort((a, b) => {
    if (!a.task.time) return b.task.time ? 1 : 0;
    if (!b.task.time) return -1;
    return a.task.time.localeCompare(b.task.time);
  });
  const highlight = [...periods.manha, ...periods.tarde, ...periods.noite].find((item) => item.situation !== "feita" && item.situation !== "aguardando");
  return { child, mode: child.interfaceOverride ?? interfaceModeForAge(ageOn(child.birthDate, fromIsoDate(date))), date, periods, ...(highlight ? { highlight } : {}), schoolEvents };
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
      loadChild(deps, child.id), deps.schoolEvents.listByChildBetween(child.id, monday, sunday),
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
    return { childId: child.id, name: child.name, days, schoolEvents: schoolEvents as SchoolEvent[] };
  }));
}
