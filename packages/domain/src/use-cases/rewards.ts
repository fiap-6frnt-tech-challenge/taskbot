import { REWARD_LIMITS, type GuardianId, type Reward, type RewardId } from "../entities";
import { DomainError } from "../errors";
import type { Clock, GuardianRepository, IdGenerator, RewardRepository } from "../ports";

export interface RewardDeps {
  rewards: RewardRepository;
  guardians: GuardianRepository;
  clock: Clock;
  ids: IdGenerator;
}

type RewardFields = Pick<Reward, "title" | "icon" | "cost" | "familySeal">;

/** Título de até 60 caracteres e custo inteiro de 1 a 500 peças. */
function validate(fields: RewardFields): RewardFields {
  const title = fields.title.trim();
  const errors: Record<string, string> = {};
  if (!title || title.length > REWARD_LIMITS.titleMax) errors.title = `Use de 1 a ${REWARD_LIMITS.titleMax} caracteres`;
  if (!Number.isInteger(fields.cost) || fields.cost < REWARD_LIMITS.costMin || fields.cost > REWARD_LIMITS.costMax) {
    errors.cost = `Use de ${REWARD_LIMITS.costMin} a ${REWARD_LIMITS.costMax} peças`;
  }
  if (Object.keys(errors).length > 0) throw new DomainError("dados_invalidos", "Confira os campos da experiência", { fields: errors });
  return { ...fields, title };
}

async function guardianOf(deps: RewardDeps, guardianId: GuardianId) {
  const guardian = await deps.guardians.findById(guardianId);
  if (!guardian) throw new DomainError("nao_encontrado", "Responsável não encontrado");
  return guardian;
}

async function rewardOfFamily(deps: RewardDeps, guardianId: GuardianId, rewardId: RewardId) {
  const [guardian, reward] = await Promise.all([guardianOf(deps, guardianId), deps.rewards.findById(rewardId)]);
  if (!reward) throw new DomainError("nao_encontrado", "Experiência não encontrada");
  if (reward.familyId !== guardian.familyId) throw new DomainError("fora_da_familia", "Experiência de outra família");
  return reward;
}

export async function createReward(deps: RewardDeps, input: { guardianId: GuardianId } & RewardFields): Promise<Reward> {
  const guardian = await guardianOf(deps, input.guardianId);
  const fields = validate(input);
  const reward: Reward = { id: deps.ids.next(), familyId: guardian.familyId, ...fields };
  await deps.rewards.save(reward, input.guardianId);
  return reward;
}

/** Mudar o custo não muda os pedidos que já existem: eles copiaram o custo. */
export async function updateReward(
  deps: RewardDeps,
  input: { guardianId: GuardianId; rewardId: RewardId } & Partial<RewardFields>,
): Promise<Reward> {
  const reward = await rewardOfFamily(deps, input.guardianId, input.rewardId);
  const fields = validate({
    title: input.title ?? reward.title,
    icon: input.icon ?? reward.icon,
    cost: input.cost ?? reward.cost,
    familySeal: input.familySeal ?? reward.familySeal,
  });
  const updated: Reward = { ...reward, ...fields };
  await deps.rewards.save(updated, input.guardianId);
  return updated;
}

/** Tira a experiência da loja. Nada é apagado, e os pedidos que existem continuam podendo ser decididos. */
export async function archiveReward(deps: RewardDeps, input: { guardianId: GuardianId; rewardId: RewardId }): Promise<Reward> {
  const reward = await rewardOfFamily(deps, input.guardianId, input.rewardId);
  if (reward.archivedAt) return reward;
  const archived: Reward = { ...reward, archivedAt: deps.clock.now() };
  await deps.rewards.save(archived, input.guardianId);
  return archived;
}
