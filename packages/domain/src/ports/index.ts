import type {
  Child,
  ChildId,
  CompletionId,
  FamilyId,
  Family,
  Guardian,
  GuardianId,
  Redemption,
  RedemptionId,
  Reward,
  RewardId,
  SchoolEvent,
  LegacyTask,
  LegacyTaskCompletion,
  TaskId,
  Task,
  TaskOccurrence,
  OccurrenceException,
  Alert,
  AlertSettings,
  DailySummary,
} from "../entities";

/**
 * Portas (interfaces) que a infraestrutura implementa.
 * O Supabase entra só como adaptador destas interfaces.
 */
export interface ChildRepository {
  findById(id: ChildId): Promise<Child | null>;
  listByFamily(familyId: FamilyId): Promise<Child[]>;
  save(child: Child): Promise<void>;
}

export interface FamilyRepository {
  findById(id: FamilyId): Promise<Family | null>;
}

/** A autenticação e o isolamento entre famílias são garantidos pelo adaptador. */
export interface AlertRepository {
  list(familyId: FamilyId): Promise<Alert[]>;
  markRead(familyId: FamilyId, alertId: string, at: Date): Promise<void>;
  getSettings(familyId: FamilyId): Promise<Partial<AlertSettings> | null>;
  saveSettings(familyId: FamilyId, settings: AlertSettings): Promise<void>;
  summary(familyId: FamilyId, date: string, timezone: string): Promise<DailySummary>;
}

export interface GuardianRepository {
  findById(id: GuardianId): Promise<Guardian | null>;
}

export interface LegacyTaskRepository {
  findById(id: TaskId): Promise<LegacyTask | null>;
  listByChild(childId: ChildId): Promise<LegacyTask[]>;
  save(task: LegacyTask): Promise<void>;
}

export interface LegacyCompletionRepository {
  findById(id: CompletionId): Promise<LegacyTaskCompletion | null>;
  findByTaskAndDate(taskId: TaskId, date: string): Promise<LegacyTaskCompletion | null>;
  listByChildBetween(childId: ChildId, from: string, to: string): Promise<LegacyTaskCompletion[]>;
  listAwaitingByFamily(familyId: FamilyId): Promise<LegacyTaskCompletion[]>;
  save(completion: LegacyTaskCompletion): Promise<void>;
}

export interface RewardRepository {
  findById(id: RewardId): Promise<Reward | null>;
  listByFamily(familyId: FamilyId): Promise<Reward[]>;
  save(reward: Reward): Promise<void>;
}

export interface RedemptionRepository {
  findById(id: RedemptionId): Promise<Redemption | null>;
  save(redemption: Redemption): Promise<void>;
}

export interface SchoolEventRepository {
  listByChildBetween(childId: ChildId, from: string, to: string): Promise<SchoolEvent[]>;
  save(event: SchoolEvent): Promise<void>;
}

/** Avisos em tempo real para os responsáveis (ex.: Supabase Realtime, push). */
export interface GuardianNotifier {
  /** Implementações devem manter no máximo um alerta aberto por ocorrência. */
  helpRequested(input: { familyId: FamilyId; childId: ChildId; taskId?: TaskId; occurrenceId?: string; stepIndex?: number; stepCount?: number }): Promise<void>;
  awaitingConfirmation(input: { familyId: FamilyId; completionId: CompletionId }): Promise<void>;
}

export interface Clock {
  now(): Date;
  today(timezone: string): string;
}

export interface IdGenerator {
  next(): string;
}

/** O compare-and-swap deve gravar as duas versões na mesma transação. */
export interface TaskRepository {
  findById(id: TaskId): Promise<Task | null>;
  /** Retorna as versões em ordem de criação. */
  listByChild(childId: ChildId): Promise<Task[]>;
  /** Inclui versões atribuídas anteriormente a outra criança. */
  listBySeries(seriesId: TaskId): Promise<Task[]>;
  insert(task: Task): Promise<void>;
  replaceVersion(expectedVersion: number, previous: Task, next?: Task): Promise<boolean>;
}

export interface OccurrenceRepository {
  findById(id: string): Promise<TaskOccurrence | null>;
  save(occurrence: TaskOccurrence): Promise<void>;
  findByTaskAndDate(taskId: TaskId, date: string): Promise<TaskOccurrence | null>;
  listByChild(childId: ChildId): Promise<TaskOccurrence[]>;
}

export interface OccurrenceExceptionRepository {
  findByTaskAndDate(taskId: TaskId, date: string): Promise<OccurrenceException | null>;
  listByTaskIds(taskIds: TaskId[]): Promise<OccurrenceException[]>;
  /** Insere atomicamente sem duplicar a data prevista ou a data de destino na série. */
  saveIfAbsent(exception: OccurrenceException, seriesTaskIds: TaskId[]): Promise<boolean>;
  remove(taskId: TaskId, date: string): Promise<void>;
}

/** Ordem das tarefas livres em um período do dia. */
export interface DayOrderRepository {
  find(childId: ChildId, date: string, period: import("../entities").DayPeriod): Promise<TaskId[] | null>;
  save(childId: ChildId, date: string, period: import("../entities").DayPeriod, taskIds: TaskId[]): Promise<void>;
}
