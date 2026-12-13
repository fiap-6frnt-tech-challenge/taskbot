import type { ChildId, FamilyId, SchoolEventId } from "./ids";

export const SCHOOL_EVENT_KINDS = ["prova", "entrega", "evento"] as const;
export type SchoolEventKind = (typeof SCHOOL_EVENT_KINDS)[number];

export const SCHOOL_EVENT_LIMITS = { titleMax: 60 } as const;

export interface SchoolEvent {
  id: SchoolEventId;
  familyId: FamilyId;
  childId: ChildId;
  kind: SchoolEventKind;
  title: string;
  date: string; // AAAA-MM-DD
  time?: string;
}

/** Por data; no mesmo dia, o que não tem horário vem primeiro. */
export function compareSchoolEvents(a: SchoolEvent, b: SchoolEvent): number {
  return a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title, "pt-BR");
}
