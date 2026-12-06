import type { ChildId, FamilyId } from "./ids";
import type { SchoolEvent } from "./school-event";

export type AlertKind = "ajuda" | "aguardando" | "troca" | "agenda";
export type AlertMode = "na_hora" | "com_som" | "so_resumo";
export type AlertPreferenceKind = AlertKind | "atrasada" | "resumo";

export interface AlertSettings {
  summaryTime: string;
  modes: Record<AlertPreferenceKind, AlertMode>;
}

export const DEFAULT_ALERT_SETTINGS: AlertSettings = {
  summaryTime: "18:00",
  modes: { ajuda: "na_hora", aguardando: "na_hora", troca: "na_hora", agenda: "na_hora", atrasada: "na_hora", resumo: "so_resumo" },
};

export interface Alert {
  id: string;
  familyId: FamilyId;
  childId?: ChildId;
  kind: AlertKind;
  refId: string;
  data: Record<string, unknown>;
  createdAt: Date;
  readAt?: Date;
}

export interface DailySummary {
  date: string;
  completed: number;
  awaiting: number;
  help: number;
  redemptions: number;
  tomorrowEvents: SchoolEvent[];
}
