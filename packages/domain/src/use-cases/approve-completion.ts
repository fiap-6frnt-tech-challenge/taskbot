import {
  CONSTANCY_BONUS,
  SKILL_XP_BY_AUTONOMY,
  SKILLS,
  computeBalance,
  earnsConstancyBonus,
  evaluateAchievements,
  weekStartOf,
  type AchievementKey,
  type Autonomy,
  type ChildId,
  type DoneTaskFacts,
  type GuardianId,
  type LedgerEntry,
  type OccurrenceException,
  type Skill,
  type TaskOccurrence,
} from "../entities";
import { DomainError } from "../errors";
import type { ApprovalCommands, BatchApproval, OccurrenceRepository } from "../ports";

/*
 * Regras da aprovação (gamificacao.md, seções 10, 11 e 14), sem leitura nem gravação.
 * O adaptador em memória lê `ChildRecords`, chama a regra e grava `ApprovalEffects` sem `await` no meio.
 * No Supabase, as RPCs do S1-02 fazem o mesmo em SQL; a lista de cenários (G1 a G10) é o contrato.
 */

/** O que a regra precisa da criança, lido de uma vez com a ocorrência. */
export interface ChildRecords {
  occurrences: TaskOccurrence[];
  /** Para a data efetiva das adiadas. */
  exceptions: OccurrenceException[];
  ledger: LedgerEntry[];
  achievements: AchievementKey[];
  /** Peças dos pedidos de troca aguardando. */
  reserved: number;
}

/** Tudo o que muda junto. Os lançamentos repetidos (mesma chave) são ignorados. */
export interface ApprovalEffects {
  occurrence: TaskOccurrence;
  ledger: Omit<LedgerEntry, "id">[];
  achievements: AchievementKey[];
}

export const UNDO_WINDOW_MINUTES = 10;

/** A data em que a ocorrência acontece: a nova, se foi adiada. */
export function effectiveDateOf(occurrence: Pick<TaskOccurrence, "taskId" | "date">, exceptions: OccurrenceException[]): string {
  const postponed = exceptions.find((e) => e.kind === "adiada" && e.taskId === occurrence.taskId && e.date === occurrence.date);
  return postponed?.postponedTo ?? occurrence.date;
}

/** Pontos por habilidade: a soma dos pontos das ocorrências feitas. */
export function skillXpOf(occurrences: TaskOccurrence[]): Record<Skill, number> {
  const xp = Object.fromEntries(SKILLS.map((skill) => [skill, 0])) as Record<Skill, number>;
  for (const o of occurrences) if (o.status === "feita") xp[o.skill] += o.xp;
  return xp;
}

function doneFacts(occurrences: TaskOccurrence[], exceptions: OccurrenceException[]): DoneTaskFacts[] {
  return occurrences
    .filter((o) => o.status === "feita" && o.autonomy)
    .map((o) => ({ date: effectiveDateOf(o, exceptions), skill: o.skill, autonomy: o.autonomy!, helpRequested: o.helpRequested }));
}

const withOccurrence = (list: TaskOccurrence[], occurrence: TaskOccurrence) => [...list.filter((o) => o.id !== occurrence.id), occurrence];

/** Bônus de constância depois da mudança: entra com 5 dias e nenhum em vigor; sai (estorno) abaixo de 5 com um em vigor. */
function settleBonus(records: ChildRecords, occurrences: TaskOccurrence[], childId: ChildId, weekStart: string, actor: GuardianId | undefined, now: Date) {
  const refId = `${childId}:${weekStart}`;
  const given = records.ledger.filter((e) => e.kind === "bonus" && e.refId === refId).length;
  const reversed = records.ledger.filter((e) => e.kind === "estorno" && e.refId === refId).length;
  const earns = earnsConstancyBonus(doneFacts(occurrences, records.exceptions), weekStart);
  if (earns && given === reversed) return [{ childId, kind: "bonus" as const, amount: CONSTANCY_BONUS.pieces, refId, seq: given + 1, createdAt: now }];
  if (!earns && given > reversed) return [{ childId, kind: "estorno" as const, amount: -CONSTANCY_BONUS.pieces, refId, seq: given, createdBy: actor, createdAt: now }];
  return [];
}

const newAchievements = (records: ChildRecords, occurrences: TaskOccurrence[]) =>
  evaluateAchievements({ xp: skillXpOf(occurrences), done: doneFacts(occurrences, records.exceptions), earned: records.achievements });

/** "Já aprovada por Ana às 18h02": o estado atual, quem aprovou e quando. */
export function occurrenceConflict(occurrence: TaskOccurrence, by = occurrence.approvedBy, at = occurrence.approvedAt): DomainError {
  return new DomainError("status_invalido", "A ocorrência já mudou de estado", { status: occurrence.status, by, at });
}

const notAllowed = (reason: string, message: string) => new DomainError("acao_nao_permitida", message, { reason });

/** Feito: aprovação de um responsável ou Terminei na automática (sem `actor`). Quem chama já conferiu o estado. */
export function planCompletion(records: ChildRecords, occurrence: TaskOccurrence, autonomy: Autonomy, actor: GuardianId | undefined, now: Date): ApprovalEffects {
  const done: TaskOccurrence = {
    ...occurrence,
    status: "feita",
    autonomy,
    xp: SKILL_XP_BY_AUTONOMY[autonomy],
    approvalSeq: occurrence.approvalSeq + 1,
    approvedBy: actor,
    approvedAt: now,
    submittedAt: occurrence.submittedAt ?? now,
  };
  const occurrences = withOccurrence(records.occurrences, done);
  const week = weekStartOf(effectiveDateOf(done, records.exceptions));
  return {
    occurrence: done,
    ledger: [
      { childId: done.childId, kind: "tarefa", amount: done.pieces, refId: done.id, seq: done.approvalSeq, createdBy: actor, createdAt: now },
      ...settleBonus(records, occurrences, done.childId, week, actor, now),
    ],
    achievements: newAchievements(records, occurrences),
  };
}

/** Terminei na confirmação automática: "Fez sozinho", ou "Com ajuda" se a criança pediu ajuda. */
export const planAutomatic = (records: ChildRecords, occurrence: TaskOccurrence, now: Date) =>
  planCompletion(records, occurrence, occurrence.helpRequested ? "com_ajuda" : "sozinho", undefined, now);

/** Aprovar. Repetir (mesmo responsável e mesma autonomia) devolve null: nada muda. */
export function planApproval(records: ChildRecords, occurrence: TaskOccurrence, guardianId: GuardianId, autonomy: Autonomy, now: Date): ApprovalEffects | null {
  if (occurrence.status === "feita" && occurrence.approvedBy === guardianId && occurrence.autonomy === autonomy) return null;
  if (occurrence.status !== "aguardando") throw occurrenceConflict(occurrence);
  return planCompletion(records, occurrence, autonomy, guardianId, now);
}

/**
 * Desfazer: até 10 minutos, só numa aprovação de responsável e só se o saldo disponível cobre o estorno
 * (da tarefa e, se a semana cair para 4 dias, do bônus). Os pontos saem; o nível e as conquistas ficam.
 */
export function planUndo(records: ChildRecords, occurrence: TaskOccurrence, guardianId: GuardianId, now: Date): ApprovalEffects | null {
  if (occurrence.status === "aguardando") {
    const undone = records.ledger.find((e) => e.kind === "estorno" && e.refId === occurrence.id && e.seq === occurrence.approvalSeq);
    if (undone?.createdBy === guardianId) return null;
    if (undone) throw occurrenceConflict(occurrence, undone.createdBy, undone.createdAt);
  }
  if (occurrence.status !== "feita") throw occurrenceConflict(occurrence);
  if (!occurrence.approvedBy) throw notAllowed("confirmacao_automatica", "A confirmação automática não pode ser desfeita");
  if (now.getTime() - occurrence.approvedAt!.getTime() >= UNDO_WINDOW_MINUTES * 60_000) {
    throw notAllowed("prazo", "O prazo de 10 minutos para desfazer passou. Você ainda pode corrigir a autonomia");
  }

  const { autonomy: _autonomy, approvedBy: _by, approvedAt: _at, ...rest } = occurrence;
  const back: TaskOccurrence = { ...rest, status: "aguardando", xp: 0 };
  const occurrences = withOccurrence(records.occurrences, back);
  const week = weekStartOf(effectiveDateOf(occurrence, records.exceptions));
  const ledger = [
    { childId: occurrence.childId, kind: "estorno" as const, amount: -occurrence.pieces, refId: occurrence.id, seq: occurrence.approvalSeq, createdBy: guardianId, createdAt: now },
    ...settleBonus(records, occurrences, occurrence.childId, week, guardianId, now),
  ];
  const out = -ledger.reduce((sum, e) => sum + e.amount, 0);
  if (computeBalance(records.ledger, records.reserved).available < out) {
    throw notAllowed("pecas_reservadas", "As peças desta tarefa estão reservadas num pedido. Você ainda pode corrigir a autonomia");
  }
  return { occurrence: back, ledger, achievements: [] };
}

/** Corrigir autonomia: as peças não mudam, e os pontos passam a ser o maior valor já creditado. Pode dar conquistas, nunca tirar. */
export function planCorrection(records: ChildRecords, occurrence: TaskOccurrence, autonomy: Autonomy): ApprovalEffects | null {
  if (occurrence.status !== "feita") throw occurrenceConflict(occurrence);
  if (occurrence.autonomy === autonomy) return null;
  const corrected: TaskOccurrence = { ...occurrence, autonomy, xp: Math.max(occurrence.xp, SKILL_XP_BY_AUTONOMY[autonomy]) };
  return { occurrence: corrected, ledger: [], achievements: newAchievements(records, withOccurrence(records.occurrences, corrected)) };
}

// Casos de uso: validam a entrada e chamam a porta, que faz tudo de uma vez.

export interface ApproveCompletionDeps {
  approvals: ApprovalCommands;
}

function checkAutonomy(autonomy: Autonomy) {
  if (!Object.hasOwn(SKILL_XP_BY_AUTONOMY, autonomy)) throw new DomainError("dados_invalidos", "autonomy", { fields: ["autonomy"] });
}

/** Aprovar (T07): credita peças, pontos, bônus e conquistas. Outro responsável que chega depois recebe `status_invalido`. */
export async function approveCompletion(deps: ApproveCompletionDeps, input: { guardianId: GuardianId; completionId: string; autonomy: Autonomy }): Promise<TaskOccurrence> {
  checkAutonomy(input.autonomy);
  return deps.approvals.approve({ guardianId: input.guardianId, occurrenceId: input.completionId, autonomy: input.autonomy });
}

/** Aprovar selecionadas: onde a criança pediu ajuda, entra "Com ajuda". As já decididas voltam à parte, com quem e quando. */
export async function approveInBatch(deps: ApproveCompletionDeps, input: { guardianId: GuardianId; completionIds: string[]; autonomy: Autonomy }): Promise<BatchApproval> {
  checkAutonomy(input.autonomy);
  return deps.approvals.approveInBatch({ guardianId: input.guardianId, occurrenceIds: input.completionIds, autonomy: input.autonomy });
}

// Um lote por autonomia. O lote força "Com ajuda" onde a criança pediu ajuda; se o responsável marcou outra, ela vai sozinha
export async function approveEach(
  deps: ApproveCompletionDeps,
  input: { guardianId: GuardianId; items: { completionId: string; autonomy: Autonomy; helpRequested: boolean }[] },
): Promise<BatchApproval> {
  input.items.forEach((item) => checkAutonomy(item.autonomy));
  const single = input.items.filter((item) => item.helpRequested && item.autonomy !== "com_ajuda");
  const groups = new Map<Autonomy, string[]>();
  for (const item of input.items) {
    if (single.includes(item)) continue;
    groups.set(item.autonomy, [...(groups.get(item.autonomy) ?? []), item.completionId]);
  }
  const result: BatchApproval = { approved: [], alreadyDecided: [] };
  for (const [autonomy, completionIds] of groups) {
    const batch = await approveInBatch(deps, { guardianId: input.guardianId, completionIds, autonomy });
    result.approved.push(...batch.approved);
    result.alreadyDecided.push(...batch.alreadyDecided);
  }
  for (const item of single) {
    try {
      result.approved.push(await approveCompletion(deps, { guardianId: input.guardianId, completionId: item.completionId, autonomy: item.autonomy }));
    } catch (error) {
      if (!(error instanceof DomainError) || error.code !== "status_invalido") throw error;
      result.alreadyDecided.push({ occurrenceId: item.completionId, details: error.details ?? {} });
    }
  }
  return result;
}

/** Desfazer (T10): a ocorrência volta para a fila, com o estorno. */
export async function undoApproval(deps: ApproveCompletionDeps, input: { guardianId: GuardianId; completionId: string }): Promise<TaskOccurrence> {
  return deps.approvals.undo({ guardianId: input.guardianId, occurrenceId: input.completionId });
}

/** Corrigir autonomia (A11): a qualquer momento depois de Feito, inclusive na automática. */
export async function correctAutonomy(deps: ApproveCompletionDeps, input: { guardianId: GuardianId; completionId: string; autonomy: Autonomy }): Promise<TaskOccurrence> {
  checkAutonomy(input.autonomy);
  return deps.approvals.correctAutonomy({ guardianId: input.guardianId, occurrenceId: input.completionId, autonomy: input.autonomy });
}

/** Pontos da criança por habilidade (no Supabase, a view `child_skill_xp`). */
export async function getSkillXp(deps: { occurrences: OccurrenceRepository }, input: { childId: ChildId }): Promise<Record<Skill, number>> {
  return skillXpOf(await deps.occurrences.listByChild(input.childId));
}
