import type { ChildId, GuardianId, Redemption, RedemptionId, RewardId } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, GuardianRepository, IdGenerator, RedemptionRepository, RewardRepository } from "../ports";

export interface RedemptionDeps {
  rewards: RewardRepository;
  redemptions: RedemptionRepository;
  children: ChildRepository;
  guardians: GuardianRepository;
  clock: Clock;
  ids: IdGenerator;
}

/** Loja de trocas: a criança pede uma experiência. As peças só saem quando o responsável aprova. */
export async function requestRedemption(deps: RedemptionDeps, input: { childId: ChildId; rewardId: RewardId }): Promise<Redemption> {
  const [reward, child] = await Promise.all([deps.rewards.findById(input.rewardId), deps.children.findById(input.childId)]);
  if (!reward || !reward.active || !child || reward.familyId !== child.familyId) {
    throw new DomainError("nao_encontrado", "Experiência não encontrada");
  }
  if (child.pieces < reward.cost) throw new DomainError("saldo_insuficiente", "Ainda faltam peças para essa troca");

  const redemption: Redemption = {
    id: deps.ids.next(),
    rewardId: reward.id,
    childId: child.id,
    cost: reward.cost,
    status: "pendente",
    requestedAt: deps.clock.now(),
  };
  await deps.redemptions.save(redemption);
  return redemption;
}

export async function decideRedemption(
  deps: RedemptionDeps,
  input: { guardianId: GuardianId; redemptionId: RedemptionId; approve: boolean },
): Promise<Redemption> {
  const redemption = await deps.redemptions.findById(input.redemptionId);
  if (!redemption) throw new DomainError("nao_encontrado", "Pedido não encontrado");
  if (redemption.status !== "pendente") throw new DomainError("status_invalido", "Pedido já decidido");

  const [child, guardian] = await Promise.all([deps.children.findById(redemption.childId), deps.guardians.findById(input.guardianId)]);
  if (!child || !guardian) throw new DomainError("nao_encontrado", "Dados do pedido não encontrados");
  if (guardian.familyId !== child.familyId) throw new DomainError("fora_da_familia", "Responsável de outra família");

  if (input.approve) {
    if (child.pieces < redemption.cost) throw new DomainError("saldo_insuficiente", "Saldo de peças insuficiente");
    await deps.children.save({ ...child, pieces: child.pieces - redemption.cost });
  }
  const decided: Redemption = {
    ...redemption,
    status: input.approve ? "aprovado" : "recusado",
    decidedBy: guardian.id,
    decidedAt: deps.clock.now(),
  };
  await deps.redemptions.save(decided);
  return decided;
}
