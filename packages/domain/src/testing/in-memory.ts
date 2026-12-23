import { ledgerKey } from "../entities";
import { DomainError } from "../errors";
import {
  planApproval,
  planAutomatic,
  planCorrection,
  planUndo,
  occurrenceConflict,
  type ApprovalEffects,
  type ChildRecords,
} from "../use-cases/approve-completion";
import type {
  Achievement,
  Child,
  Family,
  Guardian,
  LedgerEntry,
  Redemption,
  Reward,
  SchoolEvent,
  Task,
  TaskOccurrence,
  OccurrenceException,
  Alert,
  AlertSettings,
} from "../entities";
import type {
  AchievementRepository,
  ApprovalCommands,
  BatchApproval,
  ChildRepository,
  FamilyRepository,
  Clock,
  GuardianNotifier,
  GuardianRepository,
  IdGenerator,
  LedgerRepository,
  RedemptionRepository,
  RewardRepository,
  SchoolEventRepository,
  TaskRepository,
  OccurrenceRepository,
  OccurrenceExceptionRepository,
  DayOrderRepository,
  AlertRepository,
  RedemptionCommands,
  HistoryRepository, InviteCommands, ChildSessionCommands, ActivityEntry, GuardianInvite,
} from "../ports";
import { addDays, toIsoDate } from "../use-cases/dates";

/**
 * Adaptadores em memória: usados nos testes e no modo demonstração
 * (web e mobile rodam sem Supabase configurado).
 */
class MemoryStore<T extends { id: string }> {
  readonly items: Map<string, T>;
  /** `onSet` vê cada gravação com o valor anterior, como um gatilho do banco. */
  constructor(seed: T[] = [], onSet?: (before: T | undefined, after: T) => void) {
    this.items = onSet ? new (class extends Map<string, T> {
      override set(id: string, item: T) { onSet(this.get(id), item); return super.set(id, item); }
    })() : new Map<string, T>();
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
  families?: Family[];
  children?: Child[];
  guardians?: Guardian[];
  tasks?: Task[];
  tasksV2?: Task[];
  occurrences?: TaskOccurrence[];
  exceptions?: OccurrenceException[];
  rewards?: Reward[];
  redemptions?: Redemption[];
  ledger?: LedgerEntry[];
  achievements?: Achievement[];
  schoolEvents?: SchoolEvent[];
  alerts?: Alert[];
  history?: ActivityEntry[];
  invites?: GuardianInvite[];
  pins?: Record<string, string>;
  alertSettings?: Record<string, AlertSettings>;
  now?: Date;
}

export function createInMemoryDeps(seed: InMemorySeed = {}) {
  const families = new MemoryStore(seed.families);
  const children = new MemoryStore(seed.children);
  const guardians = new MemoryStore(seed.guardians);
  const tasksV2 = new MemoryStore([...(seed.tasks ?? []), ...(seed.tasksV2 ?? [])]);
  // Como o gatilho do banco: quando a pendência acaba (tarefa sai de Aguardando, troca decidida ou cancelada), o alerta dela fica visto
  const closePendingAlert = (kind: Alert["kind"]) => (before: { id: string; status: string } | undefined, after: { status: string }) => {
    if (before?.status !== "aguardando" || after.status === "aguardando") return;
    for (const a of alertStore.all()) if (a.kind === kind && a.refId === before.id && !a.readAt) alertStore.items.set(a.id, { ...a, readAt: now });
  };
  const occurrences = new MemoryStore(seed.occurrences, closePendingAlert("aguardando"));
  const exceptions = new Map((seed.exceptions ?? []).map((e) => [`${e.taskId}:${e.date}`, e]));
  const rewards = new MemoryStore(seed.rewards);
  const redemptions = new MemoryStore(seed.redemptions, closePendingAlert("troca"));
  const schoolEvents = new MemoryStore(seed.schoolEvents);
  const alertStore = new MemoryStore(seed.alerts);
  const settingsStore = new Map(Object.entries(seed.alertSettings ?? {}));
  const dayOrderStore = new Map<string, string[]>();
  const dayOrderIds = new Map<string, string>();
  const exceptionIds = new Map((seed.exceptions ?? []).map(e => [`${e.taskId}:${e.date}`, `exception:${e.taskId}:${e.date}`]));
  // Chave única do efeito, como no banco: repetir não repete o lançamento nem a conquista
  const ledger = new Map((seed.ledger ?? []).map((e) => [ledgerKey(e), e]));
  const achievements = new Map((seed.achievements ?? []).map((a) => [`${a.childId}:${a.key}`, a]));
  const notifications: Array<{ type: string; payload: unknown }> = [];
  const historyStore = new MemoryStore(seed.history);
  const inviteStore = new MemoryStore(seed.invites);
  const pins = new Map(Object.entries(seed.pins ?? {}));
  const pinAttempts = new Map<string, { failed: number; lockedUntil?: Date }>();
  let counter = 0;
  let now = seed.now ?? new Date();
  let childSessionState: { childId: string; expiresAt: Date } | undefined;
  // O histórico usa JSON, como jsonb no Postgres; não compartilha referências com as entidades.
  const copyHistoryData = (data: Record<string, unknown>): Record<string, unknown> => JSON.parse(JSON.stringify(data)) as Record<string, unknown>;
  const logActivity = (entry: Omit<ActivityEntry, "id" | "createdAt">) => {
    let id: string;
    do { id = `activity-${++counter}`; } while (historyStore.items.has(id));
    historyStore.items.set(id, { ...entry, data: copyHistoryData(entry.data), id, createdAt: new Date(now) });
  };
  type Row = Record<string, unknown>;
  const changedFields = (before: Row, after: Row) => {
    const keys = Object.keys(after).filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
    return {
      before: Object.fromEntries(keys.map(key => [key, before[key] ?? null])),
      after: Object.fromEntries(keys.map(key => [key, after[key] ?? null])),
      changed: keys.length > 0,
    };
  };
  const taskRow = (t: Task): Row => ({ id: t.id, family_id: t.familyId, child_id: t.childId,
    title: t.title, icon: t.icon, skill: t.skill, steps: t.steps, recurrence: t.recurrence,
    period: t.period, time: t.time ?? null, confirmation: t.confirmation, pieces: t.pieces,
    free_order: t.freeOrder, series_id: t.seriesId, starts_on: t.startsOn, ends_on: t.endsOn ?? null,
    archived_at: t.archivedAt?.toISOString() ?? null, duration_minutes: t.durationMinutes ?? null, choices: t.choices ?? null });
  const childRow = (c: Child): Row => ({ id: c.id, family_id: c.familyId, name: c.name,
    birth_date: toIsoDate(c.birthDate), interface_override: c.interfaceOverride ?? null, preferences: c.preferences,
    robot_name: c.robotName, robot_color: c.robotColor, school_year: c.schoolYear ?? null });
  const rewardRow = (r: Reward): Row => ({ id: r.id, family_id: r.familyId, title: r.title, icon: r.icon,
    cost: r.cost, family_seal: r.familySeal, archived_at: r.archivedAt?.toISOString() ?? null });
  const schoolEventRow = (e: SchoolEvent): Row => ({ id: e.id, family_id: e.familyId, child_id: e.childId,
    kind: e.kind, title: e.title, date: e.date, time: e.time ?? null });
  const logDirectWrite = (entity: string, familyId: string, entityId: string, after: Row, before?: Row, guardianId?: string, childId?: string) => {
    const diff = before && changedFields(before, after);
    if (diff && !diff.changed) return;
    logActivity({ familyId, ...(childId ? { childId } : {}), ...(guardianId ? { guardianId } : {}),
      action: before ? "editar" : "criar", entity, entityId,
      data: diff ? { antes: diff.before, depois: diff.after } : { depois: after } });
  };

  // Apaga o que casa com o filtro, como a cascata do banco
  const purge = <K, V>(map: Map<K, V>, gone: (value: V, key: K) => boolean) => {
    for (const [key, value] of map) if (gone(value, key)) map.delete(key);
  };
  const purgeChild = (childId: string) => {
    const ofChild = (row: { childId?: string }) => row.childId === childId;
    for (const store of [tasksV2, occurrences, redemptions, schoolEvents, alertStore, historyStore]) purge(store.items as Map<string, { childId?: string }>, ofChild);
    for (const map of [exceptions, ledger, achievements]) purge(map as Map<string, { childId?: string }>, ofChild);
    for (const map of [dayOrderStore, dayOrderIds]) purge(map as Map<string, unknown>, (_, key) => key.startsWith(`${childId}:`));
    pins.delete(childId);
    pinAttempts.delete(childId);
    if (childSessionState?.childId === childId) childSessionState = undefined;
    children.items.delete(childId);
  };

  const childRepo: ChildRepository = {
    findById: (id) => children.findById(id),
    listByFamily: async (familyId) => children.all().filter((c) => c.familyId === familyId),
    save: async (c, guardianId) => {
      const previous = children.items.get(c.id);
      children.items.set(c.id, c);
      logDirectWrite("children", c.familyId, c.id, childRow(c), previous ? childRow(previous) : undefined, guardianId, c.id);
    },
    async remove(id, guardianId) {
      const child = children.items.get(id);
      if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
      purgeChild(id);
      logActivity({ familyId: child.familyId, guardianId, action: "excluir_perfil", entity: "children", data: {} });
    },
  };
  const familyRepo: FamilyRepository = {
    findById: (id) => families.findById(id),
    async remove(id) {
      for (const child of children.all()) if (child.familyId === id) purgeChild(child.id);
      for (const store of [guardians, rewards, alertStore, historyStore, inviteStore]) purge(store.items as Map<string, { familyId: string }>, (row) => row.familyId === id);
      settingsStore.delete(id);
      families.items.delete(id);
    },
  };
  const guardianRepo: GuardianRepository = {
    findById: (id) => guardians.findById(id),
    listByFamily: async (familyId) => guardians.all().filter((g) => g.familyId === familyId),
    async savePreferences(id, preferences) {
      const guardian = guardians.items.get(id);
      if (guardian) await guardians.save({ ...guardian, preferences });
    },
  };
  const taskV2Repo: TaskRepository = {
    findById: (id) => tasksV2.findById(id),
    listByChild: async (childId) => tasksV2.all().filter((t) => t.childId === childId),
    listBySeries: async (seriesId) => tasksV2.all().filter((t) => t.seriesId === seriesId),
    insert: async (task, guardianId) => {
      if (tasksV2.items.has(task.id)) throw new Error("Tarefa já existe");
      tasksV2.items.set(task.id, task);
      logDirectWrite("tasks", task.familyId, task.id, taskRow(task), undefined, guardianId, task.childId);
    },
    replaceVersion: async (expectedVersion, previous, next, guardianId) => {
      const current = tasksV2.items.get(previous.id);
      if (!current || current.version !== expectedVersion) return null;
      const desired = next ?? previous;
      const editable = ["childId", "title", "icon", "skill", "steps", "recurrence", "period", "time", "durationMinutes", "confirmation", "pieces", "freeOrder", "choices"] as const;
      if (!previous.archivedAt && editable.every(field => JSON.stringify(current[field]) === JSON.stringify(desired[field]))) return current;
      if (next && tasksV2.items.has(next.id)) throw new Error("Tarefa já existe");
      tasksV2.items.set(previous.id, previous);
      if (next) tasksV2.items.set(next.id, next);
      const result = next ?? previous;
      if (previous.archivedAt) {
        logActivity({ familyId: current.familyId, childId: current.childId, ...(guardianId ? { guardianId } : {}), action: "arquivar", entity: "tasks", entityId: current.id,
          data: { tarefa: current.title, corte: previous.endsOn ? addDays(previous.endsOn, 1) : null } });
      } else {
        const before = taskRow(current);
        const after = taskRow(result);
        const mutable = ["title", "icon", "skill", "steps", "recurrence", "period", "time", "duration_minutes", "confirmation", "pieces", "free_order", "child_id", "choices"];
        const changes = changedFields(Object.fromEntries(mutable.map(key => [key, before[key]])), Object.fromEntries(mutable.map(key => [key, after[key]])));
        const family = families.items.get(current.familyId);
        const today = family ? toIsoDate(now, family.timezone) : current.startsOn;
        logActivity({ familyId: current.familyId, childId: result.childId, ...(guardianId ? { guardianId } : {}), action: "editar", entity: "tasks", entityId: result.id,
          data: { serie: current.seriesId, corte: next?.startsOn ?? today, antes: changes.before, depois: changes.after } });
      }
      return next ?? previous;
    },
  };
  const occurrenceRepo: OccurrenceRepository = {
    findById: (id) => occurrences.findById(id),
    save: async (occurrence, activity) => {
      occurrences.items.set(occurrence.id, occurrence);
      if (!activity) return;
      const child = children.items.get(occurrence.childId);
      if (!child) return;
      const actor = activity.action === "revisar" ? { guardianId: activity.guardianId } : { actorChildId: occurrence.childId };
      const data = activity.action === "escolher" ? { opcao: activity.choice, titulo: occurrence.title }
        : activity.action === "terminar" ? { confirmacao: activity.confirmation, estado: occurrence.status } : {};
      logActivity({ familyId: child.familyId, childId: occurrence.childId, ...actor, action: activity.action, entity: "task_completions", entityId: occurrence.id, data });
    },
    findByTaskAndDate: async (taskId, date) => occurrences.all().find((o) => o.taskId === taskId && o.date === date) ?? null,
    listByChild: async (childId) => occurrences.all().filter((o) => o.childId === childId),
    listAwaitingByFamily: async (familyId) => {
      const ids = new Set(children.all().filter((c) => c.familyId === familyId).map((c) => c.id));
      return occurrences.all().filter((o) => o.status === "aguardando" && ids.has(o.childId));
    },
  };
  const exceptionRepo: OccurrenceExceptionRepository = {
    findByTaskAndDate: async (taskId, date) => exceptions.get(`${taskId}:${date}`) ?? null,
    listByTaskIds: async (taskIds) => [...exceptions.values()].filter((e) => taskIds.includes(e.taskId)),
    saveIfAbsent: async (exception, seriesTaskIds, expectedVersion) => {
      const key = `${exception.taskId}:${exception.date}`;
      const task = tasksV2.items.get(exception.taskId);
      if (exception.kind === "alterada") {
        if (!task) throw new DomainError("nao_encontrado", "Tarefa não encontrada");
        if (task.version !== expectedVersion) throw new DomainError("conflito_de_versao", "Tarefa alterada");
        if (occurrences.all().some(o => o.taskId === task.id && o.date === exception.date)) return false;
      }
      if (exceptions.has(key)) return false;
      if (exception.kind === "adiada" && [...exceptions.values()].some((e) =>
        seriesTaskIds.includes(e.taskId) && e.kind === "adiada" && e.postponedTo === exception.postponedTo,
      )) return false;
      exceptions.set(key, exception);
      const exceptionId = ids.next();
      exceptionIds.set(key, exceptionId);
      if (task && exception.kind === "alterada") {
        const changes = Object.fromEntries(Object.entries(exception.changes ?? {}).map(([key, value]) => [key === "durationMinutes" ? "duration_minutes" : key, value ?? null]));
        logActivity({ familyId: exception.familyId, childId: exception.childId, guardianId: exception.createdBy,
          action: "editar_so_hoje", entity: "occurrence_exceptions", entityId: exceptionId, data: { tarefa: task.title, depois: changes } });
      } else if (task) {
        logActivity({ familyId: exception.familyId, childId: exception.childId, guardianId: exception.createdBy,
          action: exception.kind === "adiada" ? "adiar" : "hoje_nao", entity: "occurrence_exceptions", entityId: exceptionId,
          data: exception.kind === "adiada" ? { tarefa: task.title, data: exception.date, nova_data: exception.postponedTo } : { tarefa: task.title, data: exception.date } });
      }
      return true;
    },
    remove: async (taskId, date, guardianId) => {
      const key = `${taskId}:${date}`;
      const exception = exceptions.get(key);
      if (!exception) return;
      const task = tasksV2.items.get(taskId);
      exceptions.delete(key);
      const entityId = exceptionIds.get(key);
      exceptionIds.delete(key);
      if (task) logActivity({ familyId: exception.familyId, childId: exception.childId, ...(guardianId ? { guardianId } : {}),
        action: "restaurar", entity: "occurrence_exceptions", ...(entityId ? { entityId } : {}), data: { tarefa: task.title, data: date } });
    },
  };
  const dayOrders: DayOrderRepository = {
    find: async (childId, date, period) => dayOrderStore.get(`${childId}:${date}:${period}`) ?? null,
    save: async (childId, date, period, taskIds) => {
      const key = `${childId}:${date}:${period}`;
      if (JSON.stringify(dayOrderStore.get(key)) === JSON.stringify(taskIds)) return;
      dayOrderStore.set(key, [...taskIds]);
      let entityId = dayOrderIds.get(key);
      if (!entityId) { entityId = ids.next(); dayOrderIds.set(key, entityId); }
      const child = children.items.get(childId);
      if (child) logActivity({ familyId: child.familyId, childId, actorChildId: childId, action: "reordenar", entity: "day_orders", entityId,
        data: { periodo: period, ordem: [...taskIds] } });
    },
  };
  const rewardRepo: RewardRepository = {
    findById: (id) => rewards.findById(id),
    listByFamily: async (familyId) => rewards.all().filter((r) => r.familyId === familyId),
    save: async (r, guardianId) => {
      const previous = rewards.items.get(r.id);
      rewards.items.set(r.id, r);
      logDirectWrite("rewards", r.familyId, r.id, rewardRow(r), previous ? rewardRow(previous) : undefined, guardianId);
    },
  };
  const redemptionRepo: RedemptionRepository = {
    findById: (id) => redemptions.findById(id),
    listByChild: async (childId) => redemptions.all().filter((r) => r.childId === childId),
    findAwaiting: async (childId, rewardId) =>
      redemptions.all().find((r) => r.childId === childId && r.rewardId === rewardId && r.status === "aguardando") ?? null,
    save: (r) => redemptions.save(r),
  };
  const redemptionConflict = (r: Redemption) => new DomainError("status_invalido", `Pedido já está ${r.status}`, {
    status: r.status, by: r.completedBy ?? r.decidedBy ?? (r.cancelledAt ? r.childId : undefined),
    at: r.completedAt ?? r.decidedAt ?? r.cancelledAt,
  });
  const guardianRedemption = (guardianId: string, redemptionId: string) => {
    const redemption = redemptions.items.get(redemptionId);
    const child = redemption && children.items.get(redemption.childId);
    const guardian = guardians.items.get(guardianId);
    if (!redemption || !child || !guardian) throw new DomainError("nao_encontrado", "Dados do pedido não encontrados");
    if (child.familyId !== guardian.familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");
    return { redemption, child, guardian };
  };
  // Nenhum comando cede o controle entre a validação e a gravação.
  const redemptionCommands: RedemptionCommands = {
    async request({ childId, rewardId }) {
      const child = children.items.get(childId);
      const reward = rewards.items.get(rewardId);
      if (!child || !reward || reward.archivedAt || child.familyId !== reward.familyId) throw new DomainError("nao_encontrado", "Experiência não encontrada");
      const existing = redemptions.all().find(r => r.childId === childId && r.rewardId === rewardId && r.status === "aguardando");
      if (existing) return existing;
      const balance = [...ledger.values()].filter(e => e.childId === childId).reduce((sum, e) => sum + e.amount, 0);
      const reserved = redemptions.all().filter(r => r.childId === childId && r.status === "aguardando").reduce((sum, r) => sum + r.cost, 0);
      if (balance - reserved < reward.cost) {
        const missing = reward.cost - (balance - reserved);
        throw new DomainError("saldo_insuficiente", `Faltam ${missing} ${missing === 1 ? "peça" : "peças"}`, { missing });
      }
      const redemption: Redemption = { id: ids.next(), childId, rewardId, cost: reward.cost, status: "aguardando", requestedAt: now };
      redemptions.items.set(redemption.id, redemption);
      const payload = { familyId: child.familyId, childId, redemptionId: redemption.id };
      notifications.push({ type: "troca", payload });
      const alertId = `alerta-${++counter}`;
      alertStore.items.set(alertId, { id: alertId, familyId: child.familyId, childId, kind: "troca", refId: redemption.id, data: { titulo: reward.title, custo: reward.cost }, createdAt: now });
      logActivity({ familyId: child.familyId, childId, actorChildId: childId, action: "pedir_troca", entity: "redemptions", entityId: redemption.id, data: { titulo: reward.title, custo: reward.cost } });
      return redemption;
    },
    async cancel({ childId, redemptionId }) {
      const r = redemptions.items.get(redemptionId);
      if (!r || r.childId !== childId) throw new DomainError("nao_encontrado", "Pedido não encontrado");
      if (r.status === "cancelada") return r;
      if (r.status !== "aguardando") throw redemptionConflict(r);
      const cancelled: Redemption = { ...r, status: "cancelada", cancelledAt: now };
      redemptions.items.set(r.id, cancelled);
      logActivity({ familyId: children.items.get(childId)!.familyId, childId, actorChildId: childId, action: "cancelar_troca", entity: "redemptions", entityId: r.id, data: {} });
      return cancelled;
    },
    async decide({ guardianId, redemptionId, approve, scheduledFor }) {
      const { redemption: r, child, guardian } = guardianRedemption(guardianId, redemptionId);
      const target = approve ? "combinada" : "recusada";
      if (r.status !== "aguardando") {
        if (r.status === target && r.decidedBy === guardian.id) return r;
        throw redemptionConflict(r);
      }
      if (approve) {
        const entry: LedgerEntry = { id: ids.next(), childId: r.childId, kind: "troca", amount: -r.cost, refId: r.id, seq: 1, createdBy: guardianId, createdAt: now };
        ledger.set(ledgerKey(entry), entry);
      }
      const decided: Redemption = { ...r, status: target, decidedBy: guardianId, decidedAt: now, ...(approve && scheduledFor ? { scheduledFor } : {}) };
      redemptions.items.set(r.id, decided);
      logActivity({ familyId: child.familyId, childId: child.id, guardianId, action: approve ? "combinar_troca" : "recusar_troca", entity: "redemptions", entityId: r.id, data: { custo: r.cost, dia: decided.scheduledFor ?? null } });
      return decided;
    },
    async complete({ guardianId, redemptionId }) {
      const { redemption: r, child } = guardianRedemption(guardianId, redemptionId);
      if (r.status === "realizada") return r;
      if (r.status !== "combinada") throw redemptionConflict(r);
      const completed: Redemption = { ...r, status: "realizada", completedBy: guardianId, completedAt: now };
      redemptions.items.set(r.id, completed);
      const reward = rewards.items.get(r.rewardId);
      logActivity({ familyId: child.familyId, childId: child.id, guardianId, action: "realizar_troca", entity: "redemptions", entityId: r.id, data: { titulo: reward?.title ?? null, selo: reward?.familySeal ?? null } });
      if (reward?.familySeal) {
        for (const member of children.all().filter(c => c.familyId === child.familyId)) {
          const key = `selo:${r.rewardId}` as const;
          const id = `${member.id}:${key}`;
          if (!achievements.has(id)) achievements.set(id, { childId: member.id, key, earnedAt: now });
        }
      }
      return completed;
    },
    async reschedule({ guardianId, redemptionId, scheduledFor }) {
      const { redemption: r, child } = guardianRedemption(guardianId, redemptionId);
      if (r.status !== "combinada") throw redemptionConflict(r);
      const { scheduledFor: _antes, ...rest } = r;
      const rescheduled: Redemption = { ...rest, ...(scheduledFor ? { scheduledFor } : {}) };
      redemptions.items.set(r.id, rescheduled);
      logActivity({ familyId: child.familyId, childId: child.id, guardianId, action: "mudar_dia_troca", entity: "redemptions", entityId: r.id, data: { dia: scheduledFor ?? null } });
      return rescheduled;
    },
  };

  const history: HistoryRepository = {
    list: async (familyId, { limit, byGuardians, childId, actor, entities, since, before } = {}) => {
      const sorted = historyStore.all().filter(e => e.familyId === familyId).reverse()
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      // O cursor vale pela posição, como o id crescente no Postgres; um cursor desconhecido não traz nada
      const start = before === undefined ? 0 : sorted.findIndex(e => e.id === before) + 1 || sorted.length;
      return sorted.slice(start)
        .filter(e => (!byGuardians || e.guardianId) && (!childId || e.childId === childId)
          && (!actor || ("guardianId" in actor ? e.guardianId === actor.guardianId : e.actorChildId === actor.childId))
          && (!entities || entities.includes(e.entity)) && (!since || e.createdAt >= since))
        .slice(0, limit)
        .map(entry => ({ ...entry, data: copyHistoryData(entry.data), createdAt: new Date(entry.createdAt) }));
    },
  };
  const invites: InviteCommands = {
    async list(familyId) { return inviteStore.all().filter(i => i.familyId === familyId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); },
    async create(guardianId, email) {
      const guardian = guardians.items.get(guardianId);
      if (!guardian) throw new DomainError("sem_permissao", "Responsável não encontrado");
      const normalized = email.trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(normalized)) throw new DomainError("dados_invalidos", "E-mail inválido", { campos: ["invite_email"] });
      const id = ids.next();
      const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
      let n = counter;
      let code = "";
      for (let i = 0; i < 8; i++) { code = alphabet[n % alphabet.length] + code; n = Math.floor(n / alphabet.length); }
      const invite: GuardianInvite = { id, familyId: guardian.familyId, email: normalized, invitedBy: guardianId,
        code, createdAt: now, expiresAt: new Date(now.getTime() + 48 * 60 * 60 * 1000) };
      inviteStore.items.set(id, invite);
      logActivity({ familyId: guardian.familyId, guardianId, action: "convidar", entity: "guardian_invites", entityId: id, data: { email: normalized } });
      return invite;
    },
    async revoke(guardianId, inviteId) {
      const guardian = guardians.items.get(guardianId);
      const invite = inviteStore.items.get(inviteId);
      if (!guardian) throw new DomainError("sem_permissao", "Responsável não encontrado");
      if (!invite) throw new DomainError("nao_encontrado", "Convite não encontrado");
      if (guardian.familyId !== invite.familyId) throw new DomainError("fora_da_familia", "Convite de outra família");
      if (invite.revokedAt) return invite;
      if (invite.acceptedAt) throw new DomainError("acao_nao_permitida", "Convite já usado", { motivo: "usado" });
      const updated = { ...invite, revokedAt: now };
      inviteStore.items.set(invite.id, updated);
      logActivity({ familyId: guardian.familyId, guardianId, action: "revogar_convite", entity: "guardian_invites", entityId: invite.id, data: { email: invite.email } });
      return updated;
    },
    async accept({ guardianId, email, name, code }) {
      if (guardians.items.has(guardianId)) throw new DomainError("acao_nao_permitida", "Conta já tem família", { motivo: "ja_tem_familia" });
      if (!name.trim() || name.trim().length > 60) throw new DomainError("dados_invalidos", "Nome inválido", { campos: ["guardian_name"] });
      const invite = inviteStore.all().find(i => i.code === code.trim().toUpperCase());
      if (!invite) throw new DomainError("nao_encontrado", "Convite não encontrado");
      const motivo = invite.email !== email.toLowerCase() ? "outro_email" : invite.revokedAt ? "revogado" : invite.acceptedAt ? "usado" : invite.expiresAt <= now ? "vencido" : undefined;
      if (motivo) throw new DomainError("convite_invalido", "Convite inválido", { motivo });
      guardians.items.set(guardianId, { id: guardianId, familyId: invite.familyId, name: name.trim(), email });
      inviteStore.items.set(invite.id, { ...invite, acceptedAt: now });
      logActivity({ familyId: invite.familyId, guardianId, action: "aceitar_convite", entity: "guardian_invites", entityId: invite.id, data: {} });
      return invite.familyId;
    },
  };
  const childSession: ChildSessionCommands = {
    async setPin(guardianId, childId, pin) {
      const guardian = guardians.items.get(guardianId);
      const child = children.items.get(childId);
      if (!guardian) throw new DomainError("sem_permissao", "Responsável não encontrado");
      if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
      if (guardian.familyId !== child.familyId) throw new DomainError("fora_da_familia", "Criança de outra família");
      if (!/^\d{4}$/.test(pin)) throw new DomainError("dados_invalidos", "PIN inválido", { campos: ["pin"] });
      pins.set(childId, pin);
      pinAttempts.delete(childId);
      logActivity({ familyId: child.familyId, childId, guardianId, action: "trocar_pin", entity: "children", entityId: childId, data: {} });
    },
    async signIn(childId, pin) {
      if (!children.items.has(childId) || !pins.has(childId)) return { ok: false, remainingAttempts: 5 };
      const state = pinAttempts.get(childId);
      if (state?.lockedUntil && state.lockedUntil > now) throw new DomainError("pin_bloqueado", "PIN bloqueado", { bloqueadoAte: state.lockedUntil.toISOString() });
      if (pins.get(childId) !== pin) {
        const failed = (state?.lockedUntil ? 0 : state?.failed ?? 0) + 1;
        if (failed >= 5) {
          const lockedUntil = new Date(now.getTime() + 15 * 60 * 1000);
          pinAttempts.set(childId, { failed: 0, lockedUntil });
          throw new DomainError("pin_bloqueado", "PIN bloqueado", { bloqueadoAte: lockedUntil.toISOString() });
        }
        pinAttempts.set(childId, { failed });
        return { ok: false, remainingAttempts: 5 - failed };
      }
      pinAttempts.delete(childId);
      childSessionState = { childId, expiresAt: new Date(now.getTime() + 12 * 60 * 60 * 1000) };
      return { ok: true, ...childSessionState };
    },
    async currentChildId() { return childSessionState && childSessionState.expiresAt > now ? childSessionState.childId : null; },
    async signOut() { childSessionState = undefined; },
  };
  const ledgerRepo: LedgerRepository = {
    listByChild: async (childId) => [...ledger.values()].filter((e) => e.childId === childId),
    append: async (entry) => {
      if (ledger.has(ledgerKey(entry))) return false;
      ledger.set(ledgerKey(entry), entry);
      return true;
    },
  };
  const achievementRepo: AchievementRepository = {
    listByChild: async (childId) => [...achievements.values()].filter((a) => a.childId === childId),
    addMany: async (items) => {
      const added = items.filter((a) => !achievements.has(`${a.childId}:${a.key}`));
      for (const a of added) achievements.set(`${a.childId}:${a.key}`, a);
      return added;
    },
    markSeen: async (childId, keys, at) => {
      for (const key of keys) {
        const a = achievements.get(`${childId}:${key}`);
        if (a && !a.seenAt) achievements.set(`${childId}:${key}`, { ...a, seenAt: at });
      }
    },
  };
  // Aprovação atômica: cada comando lê e grava sem await no meio, como uma transação (ADR-004, regra 12)
  const records = (childId: string): ChildRecords => ({
    occurrences: occurrences.all().filter((o) => o.childId === childId),
    exceptions: [...exceptions.values()],
    ledger: [...ledger.values()].filter((e) => e.childId === childId),
    achievements: [...achievements.values()].filter((a) => a.childId === childId).map((a) => a.key),
    reserved: redemptions.all().filter((r) => r.childId === childId && r.status === "aguardando").reduce((sum, r) => sum + r.cost, 0),
  });
  const commit = ({ occurrence, ledger: entries, achievements: keys }: ApprovalEffects) => {
    occurrences.items.set(occurrence.id, occurrence);
    for (const entry of entries) if (!ledger.has(ledgerKey(entry))) ledger.set(ledgerKey(entry), { ...entry, id: ids.next() });
    for (const key of keys) {
      const id = `${occurrence.childId}:${key}`;
      if (!achievements.has(id)) achievements.set(id, { childId: occurrence.childId, key, earnedAt: now });
    }
    return occurrence;
  };
  const guardianOccurrence = (guardianId: string, occurrenceId: string) => {
    const occurrence = occurrences.items.get(occurrenceId);
    const child = occurrence && children.items.get(occurrence.childId);
    const guardian = guardians.items.get(guardianId);
    if (!occurrence || !child || !guardian) throw new DomainError("nao_encontrado", "Ocorrência não encontrada");
    if (guardian.familyId !== child.familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");
    return occurrence;
  };
  const approvalCore: ApprovalCommands = {
    approve: async ({ guardianId, occurrenceId, autonomy }) => {
      const occurrence = guardianOccurrence(guardianId, occurrenceId);
      const effects = planApproval(records(occurrence.childId), occurrence, guardianId, autonomy, now);
      if (!effects) return occurrence;
      const result = commit(effects);
      logActivity({ familyId: children.items.get(occurrence.childId)!.familyId, childId: occurrence.childId, guardianId, action: "aprovar", entity: "task_completions", entityId: occurrenceId, data: { autonomia: autonomy, pecas: result.pieces, pontos: result.xp } });
      return result;
    },
    approveInBatch: async ({ guardianId, occurrenceIds, autonomy }) => {
      // Confere todos antes: um item de outra família desfaz o lote inteiro
      const unique = [...new Set(occurrenceIds)];
      unique.forEach((id) => guardianOccurrence(guardianId, id));
      const result: BatchApproval = { approved: [], alreadyDecided: [] };
      for (const id of unique) {
        const occurrence = occurrences.items.get(id)!;
        try {
          const effects = planApproval(records(occurrence.childId), occurrence, guardianId, occurrence.helpRequested ? "com_ajuda" : autonomy, now);
          result.approved.push(effects ? commit(effects) : occurrence);
          if (effects) logActivity({ familyId: children.items.get(occurrence.childId)!.familyId, childId: occurrence.childId, guardianId, action: "aprovar", entity: "task_completions", entityId: id, data: { autonomia: occurrence.helpRequested ? "com_ajuda" : autonomy, pecas: effects.occurrence.pieces, pontos: effects.occurrence.xp } });
        } catch (error) {
          if (!(error instanceof DomainError) || error.code !== "status_invalido") throw error;
          result.alreadyDecided.push({ occurrenceId: id, details: error.details ?? {} });
        }
      }
      return result;
    },
    undo: async ({ guardianId, occurrenceId }) => {
      const occurrence = guardianOccurrence(guardianId, occurrenceId);
      const effects = planUndo(records(occurrence.childId), occurrence, guardianId, now);
      if (!effects) return occurrence;
      const result = commit(effects);
      logActivity({ familyId: children.items.get(occurrence.childId)!.familyId, childId: occurrence.childId, guardianId, action: "desfazer", entity: "task_completions", entityId: occurrenceId, data: { autonomia: occurrence.autonomy ?? null, pecas: occurrence.pieces } });
      return result;
    },
    correctAutonomy: async ({ guardianId, occurrenceId, autonomy }) => {
      const occurrence = guardianOccurrence(guardianId, occurrenceId);
      const effects = planCorrection(records(occurrence.childId), occurrence, autonomy);
      if (!effects) return occurrence;
      const result = commit(effects);
      logActivity({ familyId: children.items.get(occurrence.childId)!.familyId, childId: occurrence.childId, guardianId, action: "corrigir_autonomia", entity: "task_completions", entityId: occurrenceId, data: { antes: { autonomia: occurrence.autonomy ?? null, pontos: occurrence.xp }, depois: { autonomia: result.autonomy ?? null, pontos: result.xp } } });
      return result;
    },
    completeAutomatic: async ({ occurrence }) => {
      const stored = occurrences.items.get(occurrence.id);
      if (stored?.status === "feita") return stored;
      if (stored && stored.status !== "a_fazer" && stored.status !== "em_andamento") throw occurrenceConflict(stored);
      const result = commit(planAutomatic(records(occurrence.childId), occurrence, now));
      const child = children.items.get(occurrence.childId);
      if (child) logActivity({ familyId: child.familyId, childId: occurrence.childId, actorChildId: occurrence.childId,
        action: "terminar", entity: "task_completions", entityId: occurrence.id, data: { confirmacao: "automatica", estado: result.status } });
      return result;
    },
  };
  const schoolEventRepo: SchoolEventRepository = {
    findById: (id) => schoolEvents.findById(id),
    listByFamilyFrom: async (familyId, from) => schoolEvents.all().filter((e) => e.familyId === familyId && e.date >= from),
    listByChildBetween: async (childId, from, to) =>
      schoolEvents.all().filter((e) => e.childId === childId && e.date >= from && e.date <= to),
    save: async (e, guardianId) => {
      const previous = schoolEvents.items.get(e.id);
      schoolEvents.items.set(e.id, e);
      logDirectWrite("school_events", e.familyId, e.id, schoolEventRow(e), previous ? schoolEventRow(previous) : undefined, guardianId, e.childId);
    },
    remove: async (id, guardianId) => {
      const event = schoolEvents.items.get(id);
      if (!event) return;
      schoolEvents.items.delete(id);
      logActivity({ familyId: event.familyId, childId: event.childId, ...(guardianId ? { guardianId } : {}),
        action: "apagar", entity: "school_events", entityId: id, data: { antes: schoolEventRow(event) } });
    },
  };
  const alertRepo: AlertRepository = {
    list: async (familyId) => alertStore.all().filter(a => a.familyId === familyId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    markRead: async (familyId, id, at) => {
      const alert = alertStore.items.get(id);
      if (alert?.familyId === familyId && !alert.readAt) {
        await alertStore.save({ ...alert, readAt: at });
      }
    },
    getSettings: async (familyId) => families.items.has(familyId) ? settingsStore.get(familyId) ?? {} : null,
    saveSettings: async (familyId, settings, guardianId) => {
      if (!families.items.has(familyId)) throw new Error("Família não encontrada");
      const previous = settingsStore.get(familyId) ?? {};
      settingsStore.set(familyId, settings);
      logDirectWrite("families", familyId, familyId, { alert_settings: settings }, { alert_settings: previous }, guardianId);
    },
    summary: async (familyId, date, timezone) => {
      const ids = new Set(children.all().filter(c => c.familyId === familyId).map(c => c.id));
      const day = occurrences.all().filter(o => ids.has(o.childId));
      const tomorrow = new Date(`${date}T00:00:00Z`);
      tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
      return {
        date,
        completed: day.filter(o => o.status === "feita" && o.approvedAt && toIsoDate(o.approvedAt, timezone) === date).length,
        awaiting: day.filter(o => o.status === "aguardando").length,
        help: alertStore.all().filter(a => a.familyId === familyId && a.kind === "ajuda" && toIsoDate(a.createdAt, timezone) === date).length,
        redemptions: redemptions.all().filter(r => ids.has(r.childId) && r.status === "aguardando").length,
        tomorrowEvents: schoolEvents.all().filter(e => e.familyId === familyId && e.date === tomorrow.toISOString().slice(0, 10)),
      };
    },
  };
  // Os mesmos campos que as RPCs gravam em alerts.data
  const helpAlertData = (payload: Parameters<GuardianNotifier["helpRequested"]>[0]): Record<string, unknown> => {
    const occurrence = payload.occurrenceId ? occurrences.items.get(payload.occurrenceId) : undefined;
    return occurrence ? { titulo: occurrence.title, etapa: payload.stepIndex ?? null, etapas: payload.stepCount ?? null } : { geral: true };
  };
  const notifier: GuardianNotifier = {
    helpRequested: async (payload) => {
      const refId = payload.occurrenceId ?? payload.childId;
      if (alertStore.all().some(a => a.kind === "ajuda" && a.refId === refId && !a.readAt)) return;
      const { historyStep, ...alertPayload } = payload;
      notifications.push({ type: "ajuda", payload: alertPayload });
      const alertId = `alerta-${++counter}`;
      alertStore.items.set(alertId, { id: alertId, familyId: payload.familyId, childId: payload.childId, kind: "ajuda", refId, data: helpAlertData(payload), createdAt: now });
      logActivity({ familyId: payload.familyId, childId: payload.childId, actorChildId: payload.childId,
        action: "pedir_ajuda", entity: payload.occurrenceId ? "task_completions" : "children", entityId: refId,
        data: payload.occurrenceId ? { etapa: historyStep ?? null } : { geral: true } });
    },
    awaitingConfirmation: async (payload) => {
      notifications.push({ type: "fila", payload });
      if (!alertStore.all().some(a => a.kind === "aguardando" && a.refId === payload.completionId && !a.readAt)) {
        const occurrence = occurrences.items.get(payload.completionId);
        await alertStore.save({
          id: `alerta-${++counter}`, familyId: payload.familyId, ...(occurrence ? { childId: occurrence.childId } : {}),
          kind: "aguardando", refId: payload.completionId, data: occurrence ? { titulo: occurrence.title } : {}, createdAt: now,
        });
      }
    },
    redemptionRequested: async (payload) => {
      notifications.push({ type: "troca", payload });
      const reward = rewards.items.get(redemptions.items.get(payload.redemptionId)?.rewardId ?? "");
      await alertStore.save({
        id: `alerta-${++counter}`, familyId: payload.familyId, childId: payload.childId, kind: "troca", refId: payload.redemptionId,
        data: reward ? { titulo: reward.title, custo: reward.cost } : {}, createdAt: now,
      });
    },
  };
  const clock: Clock = { now: () => now, today: (timezone) => toIsoDate(now, timezone) };
  const ids: IdGenerator = { next: () => `id-${++counter}` };
  const executionQueues = new Map<string, Promise<void>>();
  const executionLock = async <T>(childId: string, action: () => Promise<T>): Promise<T> => {
    const previous = executionQueues.get(childId) ?? Promise.resolve();
    let release!: () => void;
    const current = new Promise<void>(resolve => { release = resolve; });
    const tail = previous.then(() => current);
    executionQueues.set(childId, tail);
    await previous;
    try { return await action(); }
    finally {
      release();
      if (executionQueues.get(childId) === tail) executionQueues.delete(childId);
    }
  };
  const lockApproval = <T>(occurrenceIds: string[], action: () => Promise<T>): Promise<T> => {
    const childIds = [...new Set(occurrenceIds.map(id => occurrences.items.get(id)?.childId).filter((id): id is string => !!id))].sort();
    const acquire = (index: number): Promise<T> => index === childIds.length
      ? action()
      : executionLock(childIds[index]!, () => acquire(index + 1));
    return acquire(0);
  };
  const approvals: ApprovalCommands = {
    approve: input => lockApproval([input.occurrenceId], () => approvalCore.approve(input)),
    approveInBatch: input => lockApproval(input.occurrenceIds, () => approvalCore.approveInBatch(input)),
    undo: input => lockApproval([input.occurrenceId], () => approvalCore.undo(input)),
    correctAutonomy: input => lockApproval([input.occurrenceId], () => approvalCore.correctAutonomy(input)),
    // submitTask já está sob a trava da criança; o plano não contém await.
    completeAutomatic: input => approvalCore.completeAutomatic(input),
  };

  return {
    children: childRepo,
    families: familyRepo,
    guardians: guardianRepo,
    tasksV2: taskV2Repo,
    occurrences: occurrenceRepo,
    dayOrders,
    exceptions: exceptionRepo,
    rewards: rewardRepo,
    redemptions: redemptionRepo,
    redemptionCommands,
    history,
    invites,
    childSession,
    executionLock,
    ledger: ledgerRepo,
    achievements: achievementRepo,
    schoolEvents: schoolEventRepo,
    alerts: alertRepo,
    notifier,
    approvals,
    clock,
    ids,
    /** Inspeção nos testes */
    notifications,
    markHelpAlertRead: (occurrenceId: string) => {
      for (const alert of alertStore.all()) {
        if (alert.kind === "ajuda" && alert.refId === occurrenceId && !alert.readAt) {
          alertStore.items.set(alert.id, { ...alert, readAt: now });
        }
      }
    },
    setNow: (date: Date) => {
      now = date;
    },
  };
}
