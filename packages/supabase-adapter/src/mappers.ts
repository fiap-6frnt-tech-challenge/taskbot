import { DEFAULT_PREFERENCES, fromIsoDate, toIsoDate, type Child, type Redemption, type Reward, type SchoolEvent, type LegacyTask, type LegacyTaskCompletion, type Task, type TaskOccurrence, type OccurrenceException, type LedgerEntry, type Achievement, type ActivityEntry, type GuardianInvite } from "@taskbot/domain";

/* Conversão entre linhas do Postgres (snake_case) e entidades do domínio. */

type Row = Record<string, any>;

export const childFromRow = (r: Row): Child => ({
  id: r.id,
  familyId: r.family_id,
  name: r.name,
  birthDate: fromIsoDate(r.birth_date),
  ...(r.interface_override ? { interfaceOverride: r.interface_override } : {}),
  preferences: { ...DEFAULT_PREFERENCES, ...r.preferences },
});

export const childToRow = (c: Child): Row => ({
  id: c.id,
  family_id: c.familyId,
  name: c.name,
  birth_date: toIsoDate(c.birthDate),
  interface_override: c.interfaceOverride ?? null,
  preferences: c.preferences,
});

export const taskFromRow = (r: Row): LegacyTask => ({
  id: r.id,
  familyId: r.family_id,
  childId: r.child_id,
  title: r.title,
  icon: r.icon,
  skill: r.skill,
  steps: r.steps,
  recurrence: r.recurrence,
  period: r.period,
  ...(r.time ? { time: String(r.time).slice(0, 5) } : {}),
  confirmation: r.confirmation,
  pieces: r.pieces,
  freeOrder: r.free_order,
  ...(r.choice_group ? { choiceGroup: r.choice_group } : {}),
});

export const taskToRow = (t: LegacyTask): Row => ({
  id: t.id,
  family_id: t.familyId,
  child_id: t.childId,
  title: t.title,
  icon: t.icon,
  skill: t.skill,
  steps: t.steps,
  recurrence: t.recurrence,
  period: t.period,
  time: t.time ?? null,
  confirmation: t.confirmation,
  pieces: t.pieces,
  free_order: t.freeOrder,
  choice_group: t.choiceGroup ?? null,
});

export const completionFromRow = (r: Row): LegacyTaskCompletion => ({
  id: r.id,
  taskId: r.task_id,
  childId: r.child_id,
  date: r.date,
  status: r.status === "aprovada" ? "feita" : r.status,
  helpRequested: r.help_requested,
  ...(r.autonomy ? { autonomy: r.autonomy } : {}),
  ...(r.approved_by ? { approvedBy: r.approved_by } : {}),
  ...(r.approved_at ? { approvedAt: new Date(r.approved_at) } : {}),
});

export const completionToRow = (c: LegacyTaskCompletion, familyId: string): Row => ({
  id: c.id,
  family_id: familyId,
  task_id: c.taskId,
  child_id: c.childId,
  date: c.date,
  status: c.status,
  help_requested: c.helpRequested,
  autonomy: c.autonomy ?? null,
  approved_by: c.approvedBy ?? null,
  approved_at: c.approvedAt?.toISOString() ?? null,
});

export const rewardFromRow = (r: Row): Reward => ({
  id: r.id,
  familyId: r.family_id,
  title: r.title,
  icon: r.icon,
  cost: r.cost,
  // shortcut: o banco v1 só tem `active`; `family_seal` e `archived_at` chegam com a migração v2 (S1-01) e o adaptador v2 (S1-03)
  familySeal: r.family_seal ?? false,
  ...(r.archived_at ? { archivedAt: new Date(r.archived_at) } : r.active === false ? { archivedAt: new Date(0) } : {}),
});

export const redemptionFromRow = (r: Row): Redemption => ({
  id: r.id,
  rewardId: r.reward_id,
  childId: r.child_id,
  cost: r.cost,
  status: r.status,
  requestedAt: new Date(r.requested_at),
  ...(r.decided_by ? { decidedBy: r.decided_by } : {}),
  ...(r.decided_at ? { decidedAt: new Date(r.decided_at) } : {}),
  ...(r.scheduled_for ? { scheduledFor: r.scheduled_for } : {}),
  ...(r.completed_by ? { completedBy: r.completed_by } : {}),
  ...(r.completed_at ? { completedAt: new Date(r.completed_at) } : {}),
  ...(r.cancelled_at ? { cancelledAt: new Date(r.cancelled_at) } : {}),
});

export const schoolEventFromRow = (r: Row): SchoolEvent => ({
  id: r.id,
  familyId: r.family_id,
  childId: r.child_id,
  kind: r.kind,
  title: r.title,
  date: r.date,
  ...(r.time ? { time: String(r.time).slice(0, 5) } : {}),
});

export const taskV2FromRow = (r: Row): Task => {
  const { choiceGroup: _legacy, ...base } = taskFromRow(r);
  return { ...base, seriesId: r.series_id, startsOn: r.starts_on, version: r.version,
    ...(r.ends_on ? { endsOn: r.ends_on } : {}),
    ...(r.archived_at ? { archivedAt: new Date(r.archived_at) } : {}),
    ...(r.duration_minutes != null ? { durationMinutes: r.duration_minutes } : {}),
    ...(r.updated_by ? { updatedBy: r.updated_by } : {}),
    ...(r.updated_at ? { updatedAt: new Date(r.updated_at) } : {}),
    ...(r.choices != null ? { choices: r.choices } : {}) };
};

export const taskV2ToRow = (t: Task): Row => {
  const { choice_group: _legacy, ...base } = taskToRow(t);
  return { ...base, series_id: t.seriesId, starts_on: t.startsOn,
    ends_on: t.endsOn ?? null, version: t.version, archived_at: t.archivedAt?.toISOString() ?? null,
    duration_minutes: t.durationMinutes ?? null, choices: t.choices ?? null };
};

export const occurrenceFromRow = (r: Row): TaskOccurrence => ({
  ...completionFromRow(r), stepIndex: r.step_index, elapsedSeconds: r.elapsed_seconds,
  xp: r.xp, approvalSeq: r.approval_seq, title: r.title, skill: r.skill, pieces: r.pieces,
  ...(r.choice != null ? { choice: r.choice } : {}),
  ...(r.started_at ? { startedAt: new Date(r.started_at) } : {}),
  ...(r.submitted_at ? { submittedAt: new Date(r.submitted_at) } : {}),
});

export const exceptionFromRow = (r: Row): OccurrenceException => {
  const changes = r.changes ? { ...r.changes } : undefined;
  if (changes && "duration_minutes" in changes) {
    changes.durationMinutes = changes.duration_minutes ?? undefined;
    delete changes.duration_minutes;
  }
  if (changes && "time" in changes && changes.time === null) changes.time = undefined;
  return { familyId: r.family_id, childId: r.child_id, createdBy: r.created_by,
    taskId: r.task_id, date: r.date, kind: r.kind,
    ...(r.new_date ? { postponedTo: r.new_date } : {}), ...(changes ? { changes } : {}) };
};

export const ledgerFromRow = (r: Row): LedgerEntry => ({
  id: String(r.id), childId: r.child_id, kind: r.kind, amount: r.amount,
  refId: r.ref_id, seq: r.seq, createdAt: new Date(r.created_at),
  ...(r.created_by ? { createdBy: r.created_by } : {}),
});

export const achievementFromRow = (r: Row): Achievement => ({
  childId: r.child_id, key: r.key, earnedAt: new Date(r.earned_at),
  ...(r.seen_at ? { seenAt: new Date(r.seen_at) } : {}),
});

export const activityFromRow = (r: Row): ActivityEntry => ({
  id: String(r.id), familyId: r.family_id, action: r.action, entity: r.entity,
  data: r.data ?? {}, createdAt: new Date(r.created_at),
  ...(r.child_id ? { childId: r.child_id } : {}),
  ...(r.actor_guardian_id ? { guardianId: r.actor_guardian_id } : {}),
  ...(r.actor_child_id ? { actorChildId: r.actor_child_id } : {}),
  ...(r.entity_id ? { entityId: r.entity_id } : {}),
});

export const inviteFromRow = (r: Row): GuardianInvite => ({
  id: r.id, familyId: r.family_id, email: r.email, invitedBy: r.invited_by, code: r.code,
  createdAt: new Date(r.created_at), expiresAt: new Date(r.expires_at),
  ...(r.revoked_at ? { revokedAt: new Date(r.revoked_at) } : {}),
  ...(r.accepted_at ? { acceptedAt: new Date(r.accepted_at) } : {}),
});
