import type { Autonomy } from "./autonomy";
import type { Skill } from "./skill";

/**
 * O que as regras de evolução precisam de uma tarefa feita.
 * A ocorrência do S1-04 (`TaskOccurrence` com status `feita`) tem esses campos.
 */
export interface DoneTaskFacts {
  /** Data efetiva da ocorrência (AAAA-MM-DD), no fuso da família. */
  date: string;
  skill: Skill;
  /** Autonomia atual, já com as correções. */
  autonomy: Autonomy;
  helpRequested: boolean;
}

/** Datas AAAA-MM-DD calculadas em UTC: só o calendário importa, não o fuso da máquina. */
const isoToUtc = (iso: string) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10)));
const utcToIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const DAY_MS = 86_400_000;

export const shiftIsoDate = (iso: string, days: number) => utcToIso(isoToUtc(iso) + days * DAY_MS);

/** Segunda-feira da semana (segunda a domingo) da data. */
export function weekStartOf(iso: string): string {
  const weekday = new Date(isoToUtc(iso)).getUTCDay(); // 0 = domingo
  return shiftIsoDate(iso, -((weekday + 6) % 7));
}

/** Indicador de domínio: "X de Y vezes por conta própria" nas últimas 4 semanas (28 dias, contando hoje). */
export function masteryIndicator(done: DoneTaskFacts[], skill: Skill, today: string): { own: number; total: number } | null {
  const from = shiftIsoDate(today, -27);
  const inPeriod = done.filter((d) => d.skill === skill && d.date >= from && d.date <= today);
  if (inPeriod.length === 0) return null; // "Ainda sem tarefas nas últimas 4 semanas"
  return { own: inPeriod.filter((d) => d.autonomy === "sozinho").length, total: inPeriod.length };
}

export const CONSTANCY_BONUS = { pieces: 5, days: 5 } as const;

/** Bônus de constância: tarefas feitas em pelo menos 5 dias diferentes da semana, seguidos ou não, em qualquer autonomia. */
export function earnsConstancyBonus(done: DoneTaskFacts[], weekStart: string): boolean {
  const weekEnd = shiftIsoDate(weekStart, 6);
  const days = new Set(done.filter((d) => d.date >= weekStart && d.date <= weekEnd).map((d) => d.date));
  return days.size >= CONSTANCY_BONUS.days;
}
