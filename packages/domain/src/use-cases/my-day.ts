import { ageOn, interfaceModeForAge, type Child, type ChildId, type DayPeriod, type InterfaceMode, type SchoolEvent } from "../entities";
import { getMyDayV2, type ViewDeps } from "./occurrence-views";
import type { DayOccurrence } from "./task-v2";

export type MyDayDeps = ViewDeps;
export type MyDayItem = DayOccurrence;

export interface MyDay {
  child: Child;
  mode: InterfaceMode;
  date: string;
  periods: Record<DayPeriod, MyDayItem[]>;
  /** Uma atividade em destaque: a primeira ainda não feita. */
  highlight?: MyDayItem;
  /** Os próximos 7 dias, a partir de hoje. */
  schoolEvents: SchoolEvent[];
}

export function resolveInterfaceMode(child: Child, today: Date): InterfaceMode {
  return child.interfaceOverride ?? interfaceModeForAge(ageOn(child.birthDate, today));
}

/** Meu dia: linha do tempo manhã/tarde/noite com a agenda escolar. */
export async function getMyDay(deps: MyDayDeps, input: { childId: ChildId }): Promise<MyDay> {
  return getMyDayV2(deps, input);
}
