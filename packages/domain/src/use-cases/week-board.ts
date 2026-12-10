import type { ChildId, FamilyId, SchoolEvent } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, LegacyCompletionRepository, FamilyRepository, SchoolEventRepository, LegacyTaskRepository } from "../ports";
import { addDays, weekdayOn, occursOn } from "./dates";
import { getWeekBoardV2, type ViewDeps } from "./occurrence-views";

export interface LegacyWeekBoardDeps {
  children: ChildRepository;
  families: FamilyRepository;
  tasks: LegacyTaskRepository;
  completions: LegacyCompletionRepository;
  schoolEvents: SchoolEventRepository;
  clock: Clock;
}

export type WeekBoardDeps = LegacyWeekBoardDeps | (ViewDeps & { families: FamilyRepository });

export interface DayStatus {
  date: string;
  feito: number;
  aguardando: number;
  pendente: number;
  naoRealizada: number;
}

export interface ChildWeek {
  childId: ChildId;
  name: string;
  days: DayStatus[];
  schoolEvents: SchoolEvent[];
  /** No fuso da família. */
  today: string;
}

/** Painel da semana (segunda a domingo) por filho: feito, aguardando e pendente. */
export async function getWeekBoard(deps: WeekBoardDeps, input: { familyId: FamilyId }): Promise<ChildWeek[]> {
  const family = await deps.families.findById(input.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  if ("tasksV2" in deps) return getWeekBoardV2(deps, { familyId: input.familyId });
  const today = deps.clock.today(family.timezone);
  const weekday = weekdayOn(today);
  const monday = addDays(today, weekday === 0 ? -6 : 1 - weekday);
  const sunday = addDays(monday, 6);
  const dates = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  const children = await deps.children.listByFamily(input.familyId);
  return Promise.all(
    children.map(async (child) => {
      const [tasks, completions, schoolEvents] = await Promise.all([
        deps.tasks.listByChild(child.id),
        deps.completions.listByChildBetween(child.id, monday, sunday),
        deps.schoolEvents.listByChildBetween(child.id, monday, sunday),
      ]);
      const days = dates.map((date) => {
        const status: DayStatus = { date, feito: 0, aguardando: 0, pendente: 0, naoRealizada: 0 };
        for (const task of tasks.filter((t) => occursOn(t, date))) {
          const c = completions.find((x) => x.taskId === task.id && x.date === date);
          if (c?.status === "feita") status.feito++;
          else if (c?.status === "aguardando") status.aguardando++;
          else if (date < today) status.naoRealizada++;
          else status.pendente++;
        }
        return status;
      });
      return { childId: child.id, name: child.name, days, schoolEvents, today };
    }),
  );
}
