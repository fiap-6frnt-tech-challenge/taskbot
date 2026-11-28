import type {
  Child,
  Guardian,
  Redemption,
  Reward,
  SchoolEvent,
  Task,
  TaskCompletion,
} from "../entities";
import type {
  ChildRepository,
  Clock,
  CompletionRepository,
  GuardianNotifier,
  GuardianRepository,
  IdGenerator,
  RedemptionRepository,
  RewardRepository,
  SchoolEventRepository,
  TaskRepository,
} from "../ports";

/**
 * Adaptadores em memória: usados nos testes e no modo demonstração
 * (web e mobile rodam sem Supabase configurado).
 */
class MemoryStore<T extends { id: string }> {
  readonly items = new Map<string, T>();
  constructor(seed: T[] = []) {
    for (const item of seed) this.items.set(item.id, item);
  }
  async findById(id: string) {
    return this.items.get(id) ?? null;
  }
  async save(item: T) {
    this.items.set(item.id, item);
  }
  all() {
    return [...this.items.values()];
  }
}

export interface InMemorySeed {
  children?: Child[];
  guardians?: Guardian[];
  tasks?: Task[];
  completions?: TaskCompletion[];
  rewards?: Reward[];
  redemptions?: Redemption[];
  schoolEvents?: SchoolEvent[];
  now?: Date;
}

export function createInMemoryDeps(seed: InMemorySeed = {}) {
  const children = new MemoryStore(seed.children);
  const guardians = new MemoryStore(seed.guardians);
  const tasks = new MemoryStore(seed.tasks);
  const completions = new MemoryStore(seed.completions);
  const rewards = new MemoryStore(seed.rewards);
  const redemptions = new MemoryStore(seed.redemptions);
  const schoolEvents = new MemoryStore(seed.schoolEvents);
  const notifications: Array<{ type: string; payload: unknown }> = [];
  let counter = 0;
  let now = seed.now ?? new Date();

  const childRepo: ChildRepository = {
    findById: (id) => children.findById(id),
    listByFamily: async (familyId) => children.all().filter((c) => c.familyId === familyId),
    save: (c) => children.save(c),
  };
  const guardianRepo: GuardianRepository = { findById: (id) => guardians.findById(id) };
  const taskRepo: TaskRepository = {
    findById: (id) => tasks.findById(id),
    listByChild: async (childId) => tasks.all().filter((t) => t.childId === childId),
    save: (t) => tasks.save(t),
    delete: async (id) => void tasks.items.delete(id),
  };
  const completionRepo: CompletionRepository = {
    findById: (id) => completions.findById(id),
    findByTaskAndDate: async (taskId, date) => completions.all().find((c) => c.taskId === taskId && c.date === date) ?? null,
    listByChildBetween: async (childId, from, to) =>
      completions.all().filter((c) => c.childId === childId && c.date >= from && c.date <= to),
    listAwaitingByFamily: async (familyId) => {
      const ids = new Set(children.all().filter((c) => c.familyId === familyId).map((c) => c.id));
      return completions.all().filter((c) => c.status === "aguardando" && ids.has(c.childId));
    },
    save: (c) => completions.save(c),
  };
  const rewardRepo: RewardRepository = {
    findById: (id) => rewards.findById(id),
    listByFamily: async (familyId) => rewards.all().filter((r) => r.familyId === familyId),
    save: (r) => rewards.save(r),
  };
  const redemptionRepo: RedemptionRepository = {
    findById: (id) => redemptions.findById(id),
    save: (r) => redemptions.save(r),
  };
  const schoolEventRepo: SchoolEventRepository = {
    listByChildBetween: async (childId, from, to) =>
      schoolEvents.all().filter((e) => e.childId === childId && e.date >= from && e.date <= to),
    save: (e) => schoolEvents.save(e),
  };
  const notifier: GuardianNotifier = {
    helpRequested: async (payload) => void notifications.push({ type: "ajuda", payload }),
    awaitingConfirmation: async (payload) => void notifications.push({ type: "fila", payload }),
  };
  const clock: Clock = { now: () => now };
  const ids: IdGenerator = { next: () => `id-${++counter}` };

  return {
    children: childRepo,
    guardians: guardianRepo,
    tasks: taskRepo,
    completions: completionRepo,
    rewards: rewardRepo,
    redemptions: redemptionRepo,
    schoolEvents: schoolEventRepo,
    notifier,
    clock,
    ids,
    /** Inspeção nos testes */
    notifications,
    setNow: (date: Date) => {
      now = date;
    },
  };
}
