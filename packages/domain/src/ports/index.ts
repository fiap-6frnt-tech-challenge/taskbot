import type {
  Achievement,
  AchievementKey,
  Autonomy,
  Child,
  ChildId,
  CompletionId,
  FamilyId,
  Family,
  Guardian,
  GuardianId,
  GuardianPreferences,
  LedgerEntry,
  Redemption,
  RedemptionId,
  Reward,
  RewardId,
  SchoolEvent,
  SchoolEventId,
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
  save(child: Child, guardianId?: GuardianId): Promise<void>;
  /** Exclusão definitiva do perfil e de tudo que é da criança. */
  remove(id: ChildId, guardianId: GuardianId): Promise<void>;
}

export interface FamilyRepository {
  findById(id: FamilyId): Promise<Family | null>;
  /** Exclusão definitiva da família, com os dados das crianças e as contas de todos os responsáveis. */
  remove(id: FamilyId, guardianId: GuardianId): Promise<void>;
}

/** A autenticação e o isolamento entre famílias são garantidos pelo adaptador. */
export interface AlertRepository {
  list(familyId: FamilyId): Promise<Alert[]>;
  markRead(familyId: FamilyId, alertId: string, at: Date): Promise<void>;
  getSettings(familyId: FamilyId): Promise<Partial<AlertSettings> | null>;
  saveSettings(familyId: FamilyId, settings: AlertSettings, guardianId?: GuardianId): Promise<void>;
  summary(familyId: FamilyId, date: string, timezone: string): Promise<DailySummary>;
}

export interface GuardianRepository {
  findById(id: GuardianId): Promise<Guardian | null>;
  /** Em ordem de entrada na família. */
  listByFamily(familyId: FamilyId): Promise<Guardian[]>;
  /** Só o próprio responsável muda as dele. */
  savePreferences(id: GuardianId, preferences: GuardianPreferences): Promise<void>;
}

export interface RewardRepository {
  findById(id: RewardId): Promise<Reward | null>;
  listByFamily(familyId: FamilyId): Promise<Reward[]>;
  save(reward: Reward, guardianId?: GuardianId): Promise<void>;
}

export interface RedemptionRepository {
  findById(id: RedemptionId): Promise<Redemption | null>;
  listByChild(childId: ChildId): Promise<Redemption[]>;
  /** O pedido aguardando da criança para a experiência (há no máximo um). */
  findAwaiting(childId: ChildId, rewardId: RewardId): Promise<Redemption | null>;
  save(redemption: Redemption): Promise<void>;
}

/** Extrato de peças. O saldo é a soma dos lançamentos. */
export interface LedgerRepository {
  listByChild(childId: ChildId): Promise<LedgerEntry[]>;
  /** Grava se a chave `(kind, refId, seq)` ainda não existe. Devolve false se o efeito já estava lá. */
  append(entry: LedgerEntry): Promise<boolean>;
}

/** Conquistas, com chave única por criança. */
export interface AchievementRepository {
  listByChild(childId: ChildId): Promise<Achievement[]>;
  /** Grava as que ainda não existem e devolve só as gravadas. */
  addMany(achievements: Achievement[]): Promise<Achievement[]>;
  markSeen(childId: ChildId, keys: AchievementKey[], at: Date): Promise<void>;
}

export interface SchoolEventRepository {
  findById(id: SchoolEventId): Promise<SchoolEvent | null>;
  listByFamilyFrom(familyId: FamilyId, from: string): Promise<SchoolEvent[]>;
  listByChildBetween(childId: ChildId, from: string, to: string): Promise<SchoolEvent[]>;
  save(event: SchoolEvent, guardianId?: GuardianId): Promise<void>;
  remove(id: SchoolEventId, guardianId?: GuardianId): Promise<void>;
}

/** Avisos em tempo real para os responsáveis (ex.: Supabase Realtime, push). */
/** Lote de aprovações: as aprovadas agora e as que já tinham sido decididas, com quem e quando. */
export interface BatchApproval {
  approved: TaskOccurrence[];
  alreadyDecided: { occurrenceId: string; details: Record<string, unknown> }[];
}

/**
 * Aprovação atômica (ADR-004, regra 12): a ocorrência, o extrato, o bônus e as conquistas mudam juntos,
 * com a guarda de status. No Supabase, cada método chama uma RPC; em memória, lê e grava sem `await` no meio.
 */
export interface ApprovalCommands {
  approve(input: { guardianId: GuardianId; occurrenceId: string; autonomy: Autonomy }): Promise<TaskOccurrence>;
  approveInBatch(input: { guardianId: GuardianId; occurrenceIds: string[]; autonomy: Autonomy }): Promise<BatchApproval>;
  undo(input: { guardianId: GuardianId; occurrenceId: string }): Promise<TaskOccurrence>;
  correctAutonomy(input: { guardianId: GuardianId; occurrenceId: string; autonomy: Autonomy }): Promise<TaskOccurrence>;
  /** Terminei na confirmação automática: Feito na hora, com o crédito do TaskBot. No Supabase, já é parte de `submit_task`. */
  completeAutomatic(input: { occurrence: TaskOccurrence }): Promise<TaskOccurrence>;
}

export interface GuardianNotifier {
  /** Implementações devem manter no máximo um alerta aberto por ocorrência. */
  helpRequested(input: { familyId: FamilyId; childId: ChildId; taskId?: TaskId; occurrenceId?: string; stepIndex?: number; stepCount?: number; historyStep?: number | null }): Promise<void>;
  awaitingConfirmation(input: { familyId: FamilyId; completionId: CompletionId }): Promise<void>;
  /** "Lia quer trocar 50 peças por 'Passeio no parque'". */
  redemptionRequested(input: { familyId: FamilyId; childId: ChildId; redemptionId: RedemptionId }): Promise<void>;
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
  insert(task: Task, guardianId?: GuardianId): Promise<void>;
  replaceVersion(expectedVersion: number, previous: Task, next?: Task, guardianId?: GuardianId): Promise<Task | null>;
}

export interface OccurrenceRepository {
  findById(id: string): Promise<TaskOccurrence | null>;
  save(occurrence: TaskOccurrence, activity?: OccurrenceActivity): Promise<void>;
  findByTaskAndDate(taskId: TaskId, date: string): Promise<TaskOccurrence | null>;
  listByChild(childId: ChildId): Promise<TaskOccurrence[]>;
  listAwaitingByFamily(familyId: FamilyId): Promise<TaskOccurrence[]>;
}

export interface OccurrenceExceptionRepository {
  findByTaskAndDate(taskId: TaskId, date: string): Promise<OccurrenceException | null>;
  listByTaskIds(taskIds: TaskId[]): Promise<OccurrenceException[]>;
  /** Insere atomicamente sem duplicar a data prevista ou a data de destino na série. */
  saveIfAbsent(exception: OccurrenceException, seriesTaskIds: TaskId[], expectedVersion?: number): Promise<boolean>;
  remove(taskId: TaskId, date: string, guardianId?: GuardianId): Promise<void>;
}

/** Metadados da transição, gravados na mesma operação no adaptador em memória. */
export type OccurrenceActivity =
  | { action: "escolher"; choice: number }
  | { action: "terminar"; confirmation: "responsavel" | "automatica" }
  | { action: "revisar"; guardianId: GuardianId };

/** Ordem das tarefas livres em um período do dia. */
export interface DayOrderRepository {
  find(childId: ChildId, date: string, period: import("../entities").DayPeriod): Promise<TaskId[] | null>;
  save(childId: ChildId, date: string, period: import("../entities").DayPeriod, taskIds: TaskId[]): Promise<void>;
}

/** Operações transacionais executadas pelo armazenamento. */
export interface ExecutionCommands {
  start(taskId: TaskId, date: string): Promise<TaskOccurrence>;
  advance(occurrenceId: string, expectedStep: number): Promise<TaskOccurrence>;
  pause(occurrenceId: string, elapsedSeconds: number): Promise<TaskOccurrence>;
  resume(occurrenceId: string): Promise<TaskOccurrence>;
  choose(taskId: TaskId, date: string, choice: number): Promise<TaskOccurrence>;
  submit(taskId: TaskId, date: string): Promise<TaskOccurrence>;
  requestHelp(taskId?: TaskId, date?: string, step?: number, elapsedSeconds?: number): Promise<TaskOccurrence | null>;
  review(occurrenceId: string): Promise<TaskOccurrence>;
  reorder(date: string, period: import("../entities").DayPeriod, taskIds: TaskId[]): Promise<TaskId[]>;
}

export interface RedemptionCommands {
  request(input: { childId: ChildId; rewardId: RewardId }): Promise<Redemption>;
  cancel(input: { childId: ChildId; redemptionId: RedemptionId }): Promise<Redemption>;
  decide(input: { guardianId: GuardianId; redemptionId: RedemptionId; approve: boolean; scheduledFor?: string }): Promise<Redemption>;
  complete(input: { guardianId: GuardianId; redemptionId: RedemptionId }): Promise<Redemption>;
  reschedule(input: { guardianId: GuardianId; redemptionId: RedemptionId; scheduledFor?: string }): Promise<Redemption>;
}

export interface ActivityEntry {
  id: string;
  familyId: FamilyId;
  childId?: ChildId;
  guardianId?: GuardianId;
  actorChildId?: ChildId;
  action: string;
  entity: string;
  entityId?: string;
  data: Record<string, unknown>;
  createdAt: Date;
}
export interface HistoryFilter {
  limit?: number;
  byGuardians?: boolean;
  /** Só o que envolve esta criança. */
  childId?: ChildId;
  /** Quem fez: um responsável ou uma criança. */
  actor?: { guardianId: GuardianId } | { childId: ChildId };
  /** Tabelas do registro (tasks, redemptions...). */
  entities?: string[];
  since?: Date;
  /** Paginação: só os registros anteriores a este id. */
  before?: string;
}
export interface HistoryRepository {
  /** Da mais recente para a mais antiga. */
  list(familyId: FamilyId, filter?: HistoryFilter): Promise<ActivityEntry[]>;
}
export interface GuardianInvite {
  id: string;
  familyId: FamilyId;
  email: string;
  invitedBy: GuardianId;
  code: string;
  createdAt: Date;
  expiresAt: Date;
  revokedAt?: Date;
  acceptedAt?: Date;
}
export interface InviteCommands {
  list(familyId: FamilyId): Promise<GuardianInvite[]>;
  create(guardianId: GuardianId, email: string): Promise<GuardianInvite>;
  revoke(guardianId: GuardianId, inviteId: string): Promise<GuardianInvite>;
  accept(input: { guardianId: GuardianId; email: string; name: string; code: string }): Promise<FamilyId>;
}
export type ChildSignInResult =
  | { ok: true; childId: ChildId; expiresAt: Date }
  | { ok: false; remainingAttempts: number };
export interface ChildSessionCommands {
  setPin(guardianId: GuardianId, childId: ChildId, pin: string): Promise<void>;
  signIn(childId: ChildId, pin: string): Promise<ChildSignInResult>;
  currentChildId(): Promise<ChildId | null>;
  signOut(): Promise<void>;
}
