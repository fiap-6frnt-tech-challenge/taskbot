import type { ChildId, FamilyId, SchoolEvent } from "../entities";
import { getWeekBoardV2, type ViewDeps } from "./occurrence-views";

export type WeekBoardDeps = ViewDeps;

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
  return getWeekBoardV2(deps, input);
}
