import type { ChildId, FamilyId, SchoolEvent } from "../entities";
import type { ChildRepository, Clock, CompletionRepository, SchoolEventRepository, TaskRepository } from "../ports";
import { addDays, fromIsoDate, occursOn, toIsoDate } from "./dates";

export interface WeekBoardDeps {
  children: ChildRepository;
  tasks: TaskRepository;
  completions: CompletionRepository;
  schoolEvents: SchoolEventRepository;
  clock: Clock;
}

export interface DayStatus {
  date: string;
  feito: number;
  aguardando: number;
  pendente: number;
}

export interface ChildWeek {
  childId: ChildId;
  name: string;
  days: DayStatus[];
  schoolEvents: SchoolEvent[];
}

/** Painel da semana (segunda a domingo) por filho: feito, aguardando e pendente. */
export async function getWeekBoard(deps: WeekBoardDeps, input: { familyId: FamilyId }): Promise<ChildWeek[]> {
  const today = toIsoDate(deps.clock.now());
  const weekday = fromIsoDate(today).getDay();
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
        const status: DayStatus = { date, feito: 0, aguardando: 0, pendente: 0 };
        for (const task of tasks.filter((t) => occursOn(t, date))) {
          const c = completions.find((x) => x.taskId === task.id && x.date === date);
          if (c?.status === "aprovada") status.feito++;
          else if (c?.status === "aguardando") status.aguardando++;
          else status.pendente++;
        }
        return status;
      });
      return { childId: child.id, name: child.name, days, schoolEvents };
    }),
  );
}
