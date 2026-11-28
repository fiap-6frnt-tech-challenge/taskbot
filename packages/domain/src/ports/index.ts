import type {
  Child,
  ChildId,
  CompletionId,
  FamilyId,
  Guardian,
  GuardianId,
  Redemption,
  RedemptionId,
  Reward,
  RewardId,
  SchoolEvent,
  Task,
  TaskCompletion,
  TaskId,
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

export interface GuardianRepository {
  findById(id: GuardianId): Promise<Guardian | null>;
}

export interface TaskRepository {
  findById(id: TaskId): Promise<Task | null>;
  listByChild(childId: ChildId): Promise<Task[]>;
  save(task: Task): Promise<void>;
  delete(id: TaskId): Promise<void>;
}

export interface CompletionRepository {
  findById(id: CompletionId): Promise<TaskCompletion | null>;
  findByTaskAndDate(taskId: TaskId, date: string): Promise<TaskCompletion | null>;
  listByChildBetween(childId: ChildId, from: string, to: string): Promise<TaskCompletion[]>;
  listAwaitingByFamily(familyId: FamilyId): Promise<TaskCompletion[]>;
  save(completion: TaskCompletion): Promise<void>;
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
  helpRequested(input: { familyId: FamilyId; childId: ChildId; taskId: TaskId }): Promise<void>;
  awaitingConfirmation(input: { familyId: FamilyId; completionId: CompletionId }): Promise<void>;
}

export interface Clock {
  now(): Date;
}

export interface IdGenerator {
  next(): string;
}
