import type { ChildId, CompletionId, FamilyId, GuardianId, TaskId } from "./ids";
import type { Autonomy } from "./autonomy";
import type { Skill } from "./skill";

export type DayPeriod = "manha" | "tarde" | "noite";
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type Recurrence =
  | { kind: "uma_vez"; date: string /* AAAA-MM-DD */ }
  | { kind: "diaria" }
  | { kind: "semanal"; weekdays: Weekday[] };

/** Como a tarefa precisa ser confirmada. */
export type ConfirmationLevel = "automatica" | "responsavel";

export interface TaskStep {
  title: string;
  /** Duração sugerida para o temporizador visual, em segundos. */
  durationSeconds?: number;
}

export interface Task {
  id: TaskId;
  familyId: FamilyId;
  childId: ChildId;
  title: string;
  icon: string;
  skill: Skill;
  steps: TaskStep[];
  recurrence: Recurrence;
  period: DayPeriod;
  /** Horário opcional HH:MM */
  time?: string;
  confirmation: ConfirmationLevel;
  pieces: number;
  /** "Eu escolho": a criança pode trocar a ordem. */
  freeOrder: boolean;
  /** "Eu escolho": grupo de 3 opções, a criança escolhe 1. */
  choiceGroup?: string;
}

export type CompletionStatus = "aguardando" | "aprovada";

/** Registro de uma tarefa feita num dia. */
export interface TaskCompletion {
  id: CompletionId;
  taskId: TaskId;
  childId: ChildId;
  date: string; // AAAA-MM-DD
  status: CompletionStatus;
  /** A criança pediu ajuda durante a tarefa. */
  helpRequested: boolean;
  autonomy?: Autonomy;
  approvedBy?: GuardianId;
  approvedAt?: Date;
}
