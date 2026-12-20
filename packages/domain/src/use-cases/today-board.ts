import { ageOn, interfaceModeForAge, masteryIndicator, pieceLevel, reachedLevel, SKILLS, type ChildId, type DaySituation, type DayPeriod, type DoneTaskFacts, type FamilyId, type InterfaceMode, type OccurrenceException, type PieceLevel, type RobotColor, type Skill, type Task, type TaskChoice, type TaskOccurrence } from "../entities";
import { DomainError } from "../errors";
import type { AchievementRepository } from "../ports";
import { effectiveDateOf, skillXpOf } from "./approve-completion";
import { addDays, fromIsoDate, occursOn } from "./dates";
import { applyDayOrder, loadChildRoutine, type ViewDeps } from "./occurrence-views";
import { occurrencesOn } from "./task-v2";

export type BoardDeps = Pick<ViewDeps, "children" | "families" | "tasksV2" | "occurrences" | "exceptions" | "clock">;

export const POSTPONE_WINDOW_DAYS = 7;

export interface TodayItem {
  task: Task;
  /** Data prevista: antes de hoje quando a tarefa veio adiada para hoje. */
  date: string;
  /** "adiada" e "cancelada" aparecem só nas de hoje que saíram do dia. */
  situation: DaySituation;
  occurrence?: TaskOccurrence;
  postponedTo?: string;
  choice?: TaskChoice;
  helpRequested: boolean;
  canChange: boolean;
  canRestore: boolean;
  /** Vazio quando a tarefa acontece em todos os dias da janela: aí a tela sugere "Hoje não". */
  postponeTargets: string[];
}

export interface TodayBoard {
  date: string;
  items: TodayItem[];
  summary: { feito: number; aguardando: number; pendente: number; pediuAjuda: number };
}

const PERIOD_ORDER: Record<DayPeriod, number> = { manha: 0, tarde: 1, noite: 2 };
const SENT = new Set(["aguardando", "feita"]);

async function familyChild(deps: Pick<BoardDeps, "children" | "families">, familyId: FamilyId, childId: ChildId) {
  const child = await deps.children.findById(childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  if (child.familyId !== familyId) throw new DomainError("fora_da_familia", "Criança de outra família");
  const family = await deps.families.findById(familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  return { child, family };
}

/** Os mesmos critérios que o postponeOccurrence confere, para a tela só oferecer datas aceitas. */
export function postponeTargets(versions: Task[], exceptions: OccurrenceException[], date: string, days = POSTPONE_WINDOW_DAYS): string[] {
  const ids = new Set(versions.map((v) => v.id));
  const taken = new Set(exceptions.filter((e) => ids.has(e.taskId) && e.kind === "adiada").map((e) => e.postponedTo));
  const archivedEnd = versions.find((v) => v.archivedAt)?.endsOn;
  return Array.from({ length: days }, (_, i) => addDays(date, i + 1)).filter(
    (target) =>
      !taken.has(target) &&
      !(archivedEnd && target > archivedEnd) &&
      !versions.some((v) => target >= v.startsOn && (!v.endsOn || target <= v.endsOn) && occursOn(v, target)),
  );
}

function chosen(task: Task, occurrence?: TaskOccurrence): TaskChoice | undefined {
  return occurrence?.choice !== undefined ? task.choices?.[occurrence.choice] : undefined;
}

export async function getTodayBoard(deps: BoardDeps & Pick<ViewDeps, "dayOrders">, input: { familyId: FamilyId; childId: ChildId }): Promise<TodayBoard> {
  const { child, family } = await familyChild(deps, input.familyId, input.childId);
  const today = deps.clock.today(family.timezone);
  const { tasks, occurrences, exceptions } = await loadChildRoutine(deps, child.id);
  const exceptionOn = (taskId: string, date: string) => exceptions.find((e) => e.taskId === taskId && e.date === date);
  const versionsOf = (task: Task) => tasks.filter((t) => t.seriesId === task.seriesId);

  const items: TodayItem[] = occurrencesOn(child.id, today, today, tasks, occurrences, exceptions).map(({ task, date, situation, occurrence }) => {
    const canChange = date === today && !exceptionOn(task.id, date) && !SENT.has(occurrence?.status ?? "");
    const choice = chosen(task, occurrence);
    return {
      task,
      date,
      situation,
      ...(occurrence ? { occurrence } : {}),
      ...(choice ? { choice } : {}),
      helpRequested: occurrence?.helpRequested ?? false,
      canChange,
      canRestore: false,
      postponeTargets: canChange ? postponeTargets(versionsOf(task), exceptions, date) : [],
    };
  });

  // occurrencesOn tira do dia as adiadas e as do "Hoje não"; o painel mantém as de hoje para o Desfazer
  for (const task of tasks) {
    if (task.childId !== child.id || today < task.startsOn || (task.endsOn && today > task.endsOn) || !occursOn(task, today)) continue;
    const exception = exceptionOn(task.id, today);
    if (exception?.kind !== "cancelada" && exception?.kind !== "adiada") continue;
    const occurrence = occurrences.find((o) => o.taskId === task.id && o.date === today);
    const choice = chosen(task, occurrence);
    items.push({
      task,
      date: today,
      situation: exception.kind,
      ...(occurrence ? { occurrence } : {}),
      ...(exception.postponedTo ? { postponedTo: exception.postponedTo } : {}),
      ...(choice ? { choice } : {}),
      helpRequested: occurrence?.helpRequested ?? false,
      canChange: false,
      canRestore: !SENT.has(occurrence?.status ?? ""),
      postponeTargets: [],
    });
  }

  items.sort(
    (a, b) =>
      PERIOD_ORDER[a.task.period] - PERIOD_ORDER[b.task.period] ||
      (a.task.time ?? "99").localeCompare(b.task.time ?? "99") ||
      a.task.title.localeCompare(b.task.title, "pt-BR"),
  );

  const periods = Object.keys(PERIOD_ORDER) as DayPeriod[];
  const orders = await Promise.all(periods.map((period) => deps.dayOrders.find(child.id, today, period)));
  const ordered = periods.flatMap((period, i) => applyDayOrder(items.filter((item) => item.task.period === period), orders[i] ?? []));

  const inDay = items.filter((i) => i.situation !== "adiada" && i.situation !== "cancelada");
  return {
    date: today,
    items: ordered,
    summary: {
      feito: inDay.filter((i) => i.situation === "feita").length,
      aguardando: inDay.filter((i) => i.situation === "aguardando").length,
      pendente: inDay.filter((i) => i.situation !== "feita" && i.situation !== "aguardando").length,
      pediuAjuda: inDay.filter((i) => i.helpRequested).length,
    },
  };
}

export interface RobotPiece {
  skill: Skill;
  xp: number;
  level: PieceLevel;
  /** null sem tarefas nas últimas 4 semanas. */
  mastery: { own: number; total: number } | null;
}

export interface RobotPanel {
  name: string;
  color: RobotColor;
  mode: InterfaceMode;
  /** O responsável fixou a interface; senão, ela segue a idade. */
  fixed: boolean;
  pieces: RobotPiece[];
}

export async function getRobotPanel(
  deps: BoardDeps & { achievements: AchievementRepository },
  input: { familyId: FamilyId; childId: ChildId },
): Promise<RobotPanel> {
  const { child, family } = await familyChild(deps, input.familyId, input.childId);
  const today = deps.clock.today(family.timezone);
  const [{ occurrences, exceptions }, achievements] = await Promise.all([loadChildRoutine(deps, child.id), deps.achievements.listByChild(child.id)]);
  const facts: DoneTaskFacts[] = occurrences
    .filter((o) => o.status === "feita" && o.autonomy)
    .map((o) => ({ date: effectiveDateOf(o, exceptions), skill: o.skill, autonomy: o.autonomy!, helpRequested: o.helpRequested }));
  const xp = skillXpOf(occurrences);
  const earned = achievements.map((a) => a.key);
  return {
    name: child.robotName,
    color: child.robotColor,
    mode: child.interfaceOverride ?? interfaceModeForAge(ageOn(child.birthDate, fromIsoDate(today))),
    fixed: child.interfaceOverride !== undefined,
    pieces: SKILLS.map((skill) => ({
      skill,
      xp: xp[skill],
      level: pieceLevel(xp[skill], reachedLevel(skill, earned)),
      mastery: masteryIndicator(facts, skill, today),
    })),
  };
}
