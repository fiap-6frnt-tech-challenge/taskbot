import type { ChildId, FamilyId, SchoolEventId } from "./ids";

export type SchoolEventKind = "prova" | "entrega" | "evento";

export interface SchoolEvent {
  id: SchoolEventId;
  familyId: FamilyId;
  childId: ChildId;
  kind: SchoolEventKind;
  title: string;
  date: string; // AAAA-MM-DD
  time?: string;
}
