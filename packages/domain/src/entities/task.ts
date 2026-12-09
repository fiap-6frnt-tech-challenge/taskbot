import type { ChildId, CompletionId, FamilyId, GuardianId, OccurrenceId, TaskId } from "./ids";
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

/** Formato anterior, mantido apenas para os fluxos que serão trocados na S1-03/S1-05. */
export interface LegacyTask {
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

export type LegacyCompletionStatus = OccurrenceStatus;

/** Registro de uma tarefa feita num dia. */
export interface LegacyTaskCompletion {
  id: CompletionId;
  taskId: TaskId;
  childId: ChildId;
  date: string; // AAAA-MM-DD
  status: LegacyCompletionStatus;
  /** A criança pediu ajuda durante a tarefa. */
  helpRequested: boolean;
  autonomy?: Autonomy;
  approvedBy?: GuardianId;
  approvedAt?: Date;
}

/** Contratos v2 para as ocorrências, independentes do adaptador legado. */
export type OccurrenceStatus = "a_fazer" | "em_andamento" | "pausada" | "aguardando" | "em_revisao" | "feita";
export type DaySituation = OccurrenceStatus | "adiada" | "cancelada" | "nao_realizada";
export type ExceptionKind = "adiada" | "cancelada" | "alterada";
export type EditScope = "daqui_para_frente" | "so_hoje";

export interface TaskChoice {
  title: string;
  icon: string;
  hint?: string;
}

export interface Task extends Omit<LegacyTask, "choiceGroup"> {
  seriesId: TaskId;
  startsOn: string;
  endsOn?: string;
  version: number;
  archivedAt?: Date;
  durationMinutes?: number;
  choices?: [TaskChoice, TaskChoice, TaskChoice];
  /** Quem gravou a versão por último e quando: "Esta tarefa foi alterada por Caio às 18h05". */
  updatedBy?: GuardianId;
  updatedAt?: Date;
}

export interface TaskOccurrence extends Omit<LegacyTaskCompletion, "id" | "status"> {
  id: OccurrenceId;
  status: OccurrenceStatus;
  stepIndex: number;
  elapsedSeconds: number;
  xp: number;
  approvalSeq: number;
  choice?: 0 | 1 | 2;
  title: string;
  skill: Skill;
  pieces: number;
  startedAt?: Date;
  submittedAt?: Date;
}

export interface OccurrenceException {
  familyId: FamilyId;
  childId: ChildId;
  createdBy: GuardianId;
  taskId: TaskId;
  date: string;
  kind: ExceptionKind;
  postponedTo?: string;
  changes?: Partial<Pick<Task, "title" | "icon" | "period" | "time" | "durationMinutes" | "steps" | "pieces">>;
}
