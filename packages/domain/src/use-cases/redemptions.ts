import type { Achievement, Child, ChildId, GuardianId, Redemption, RedemptionId, RewardId } from "../entities";
import { DomainError } from "../errors";
import type {
  AchievementRepository,
  ChildRepository,
  Clock,
  GuardianNotifier,
  GuardianRepository,
  IdGenerator,
  LedgerRepository,
  RedemptionRepository,
  RewardRepository,
  RedemptionCommands,
} from "../ports";
import { getBalance } from "./balance";

export interface RedemptionDeps {
  redemptionCommands?: RedemptionCommands;
  rewards: RewardRepository;
  redemptions: RedemptionRepository;
  children: ChildRepository;
  guardians: GuardianRepository;
  ledger: LedgerRepository;
  achievements: AchievementRepository;
  notifier: GuardianNotifier;
  clock: Clock;
  ids: IdGenerator;
}

/** Quem fez a ação que mudou o estado antes, e quando: "Já aprovada por Ana às 18h02". */
function invalidStatus(redemption: Redemption): DomainError {
  const by = redemption.completedBy ?? redemption.decidedBy ?? (redemption.cancelledAt ? redemption.childId : undefined);
  const at = redemption.completedAt ?? redemption.decidedAt ?? redemption.cancelledAt;
  return new DomainError("status_invalido", `Pedido já está ${redemption.status}`, { status: redemption.status, by, at });
}

async function loadForGuardian(deps: RedemptionDeps, redemptionId: RedemptionId, guardianId: GuardianId) {
  const redemption = await deps.redemptions.findById(redemptionId);
  if (!redemption) throw new DomainError("nao_encontrado", "Pedido não encontrado");
  const [child, guardian] = await Promise.all([deps.children.findById(redemption.childId), deps.guardians.findById(guardianId)]);
  if (!child || !guardian) throw new DomainError("nao_encontrado", "Dados do pedido não encontrados");
  if (guardian.familyId !== child.familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");
  return { redemption, child, guardian };
}

/**
 * R01 · A criança pede uma experiência: as peças ficam reservadas até um responsável decidir.
 * Pedir de novo, com o pedido aguardando, devolve o mesmo pedido.
 */
export async function requestRedemption(deps: RedemptionDeps, input: { childId: ChildId; rewardId: RewardId }): Promise<Redemption> {
  if (deps.redemptionCommands) return deps.redemptionCommands.request(input);
  const [reward, child] = await Promise.all([deps.rewards.findById(input.rewardId), deps.children.findById(input.childId)]);
  if (!reward || reward.archivedAt || !child || reward.familyId !== child.familyId) {
    throw new DomainError("nao_encontrado", "Experiência não encontrada");
  }
  const awaiting = await deps.redemptions.findAwaiting(child.id, reward.id);
  if (awaiting) return awaiting;

  const { available } = await getBalance(deps, { childId: child.id });
  if (available < reward.cost) {
    const missing = reward.cost - available;
    throw new DomainError("saldo_insuficiente", `Faltam ${missing} ${missing === 1 ? "peça" : "peças"}`, { missing });
  }

  const redemption: Redemption = {
    id: deps.ids.next(),
    rewardId: reward.id,
    childId: child.id,
    cost: reward.cost,
    status: "aguardando",
    requestedAt: deps.clock.now(),
  };
  await deps.redemptions.save(redemption);
  await deps.notifier.redemptionRequested({ familyId: child.familyId, childId: child.id, redemptionId: redemption.id });
  return redemption;
}

/** R04 · A criança cancela enquanto o pedido está aguardando, e a reserva sai. */
export async function cancelRedemption(deps: RedemptionDeps, input: { childId: ChildId; redemptionId: RedemptionId }): Promise<Redemption> {
  if (deps.redemptionCommands) return deps.redemptionCommands.cancel(input);
  const redemption = await deps.redemptions.findById(input.redemptionId);
  if (!redemption || redemption.childId !== input.childId) throw new DomainError("nao_encontrado", "Pedido não encontrado");
  if (redemption.status === "cancelada") return redemption;
  if (redemption.status !== "aguardando") throw invalidStatus(redemption);

  const cancelled: Redemption = { ...redemption, status: "cancelada", cancelledAt: deps.clock.now() };
  await deps.redemptions.save(cancelled);
  return cancelled;
}

/**
 * R02 · "Combinar data e aprovar": debita o custo (lançamento `troca`) e a reserva sai.
 * R03 · "Agora não": recusa, e a reserva sai sem débito.
 * Qualquer responsável da família decide, uma vez só. Repetir a mesma decisão devolve o pedido.
 */
export async function decideRedemption(
  deps: RedemptionDeps,
  input: { guardianId: GuardianId; redemptionId: RedemptionId; approve: boolean; scheduledFor?: string },
): Promise<Redemption> {
  if (deps.redemptionCommands) return deps.redemptionCommands.decide(input);
  const { redemption, guardian } = await loadForGuardian(deps, input.redemptionId, input.guardianId);
  const target = input.approve ? "combinada" : "recusada";
  if (redemption.status !== "aguardando") {
    if (redemption.status === target && redemption.decidedBy === guardian.id) return redemption;
    throw invalidStatus(redemption);
  }

  const now = deps.clock.now();
  if (input.approve) {
    await deps.ledger.append({
      id: deps.ids.next(),
      childId: redemption.childId,
      kind: "troca",
      amount: -redemption.cost,
      refId: redemption.id,
      seq: 1,
      createdBy: guardian.id,
      createdAt: now,
    });
  }
  const decided: Redemption = {
    ...redemption,
    status: target,
    decidedBy: guardian.id,
    decidedAt: now,
    ...(input.approve && input.scheduledFor ? { scheduledFor: input.scheduledFor } : {}),
  };
  await deps.redemptions.save(decided);
  return decided;
}

/** R05 · O responsável marca a troca combinada como realizada. Se a experiência vira selo, todas as crianças da família ganham o selo. */
export async function completeRedemption(
  deps: RedemptionDeps,
  input: { guardianId: GuardianId; redemptionId: RedemptionId },
): Promise<Redemption> {
  if (deps.redemptionCommands) return deps.redemptionCommands.complete(input);
  const { redemption, child, guardian } = await loadForGuardian(deps, input.redemptionId, input.guardianId);
  if (redemption.status === "realizada") return redemption;
  if (redemption.status !== "combinada") throw invalidStatus(redemption);

  const now = deps.clock.now();
  const completed: Redemption = { ...redemption, status: "realizada", completedBy: guardian.id, completedAt: now };
  await deps.redemptions.save(completed);

  const reward = await deps.rewards.findById(redemption.rewardId);
  if (reward?.familySeal) await grantFamilySeal(deps, child, reward.id, now);
  return completed;
}

/** Na troca combinada, o responsável muda o dia combinado (ou tira o dia) sem mudar o estado. */
export async function rescheduleRedemption(
  deps: RedemptionDeps,
  input: { guardianId: GuardianId; redemptionId: RedemptionId; scheduledFor?: string },
): Promise<Redemption> {
  if (deps.redemptionCommands) return deps.redemptionCommands.reschedule(input);
  const { redemption } = await loadForGuardian(deps, input.redemptionId, input.guardianId);
  if (redemption.status !== "combinada") throw invalidStatus(redemption);
  const { scheduledFor: _antes, ...rest } = redemption;
  const rescheduled: Redemption = { ...rest, ...(input.scheduledFor ? { scheduledFor: input.scheduledFor } : {}) };
  await deps.redemptions.save(rescheduled);
  return rescheduled;
}

async function grantFamilySeal(deps: RedemptionDeps, child: Child, rewardId: RewardId, at: Date) {
  const family = await deps.children.listByFamily(child.familyId);
  const seals: Achievement[] = family.map((c) => ({ childId: c.id, key: `selo:${rewardId}`, earnedAt: at }));
  await deps.achievements.addMany(seals);
}
