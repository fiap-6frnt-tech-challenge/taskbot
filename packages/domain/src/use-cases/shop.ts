import type { Balance, ChildId, Redemption, RedemptionStatus, Reward } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, FamilyRepository, LedgerRepository, RedemptionRepository, RewardRepository } from "../ports";
import { balanceOf } from "./balance";

export interface ShopDeps {
  children: ChildRepository;
  families: FamilyRepository;
  rewards: RewardRepository;
  redemptions: RedemptionRepository;
  ledger: LedgerRepository;
  clock: Clock;
}

export interface ShopItem {
  reward: Reward;
  /** O pedido aguardando desta experiência: pedir de novo devolve ele. */
  awaiting?: Redemption;
  /** Quanto falta no saldo disponível. Zero quando dá para pedir ou já há pedido aguardando. */
  missing: number;
}

export interface ShopOrder {
  redemption: Redemption;
  /** Ausente quando a experiência saiu da loja: a criança só lê as ativas. */
  reward?: Reward;
}

export interface Shop {
  balance: Balance;
  timezone: string;
  /** AAAA-MM-DD no fuso da família. */
  today: string;
  /** Experiências ativas, da mais barata à mais cara. */
  items: ShopItem[];
  /** "Meus pedidos": aguardando, combinados e depois os encerrados, do mais recente ao mais antigo. */
  orders: ShopOrder[];
}

const ORDER: Record<RedemptionStatus, number> = { aguardando: 0, combinada: 1, realizada: 2, recusada: 2, cancelada: 2 };

/** A loja da criança (S3-04): o saldo disponível, o que dá para pedir e os próprios pedidos. */
export async function getShop(deps: ShopDeps, input: { childId: ChildId }): Promise<Shop> {
  const child = await deps.children.findById(input.childId);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  const [family, rewards, redemptions, entries] = await Promise.all([
    deps.families.findById(child.familyId),
    deps.rewards.listByFamily(child.familyId),
    deps.redemptions.listByChild(child.id),
    deps.ledger.listByChild(child.id),
  ]);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const { timezone } = family;
  const balance = balanceOf(entries, redemptions);
  const awaiting = new Map(redemptions.filter((r) => r.status === "aguardando").map((r) => [r.rewardId, r]));
  const byId = new Map(rewards.map((r) => [r.id, r]));

  const items = rewards
    .filter((reward) => !reward.archivedAt)
    .sort((a, b) => a.cost - b.cost || a.title.localeCompare(b.title, "pt-BR"))
    .map((reward): ShopItem => {
      const pending = awaiting.get(reward.id);
      return { reward, ...(pending ? { awaiting: pending } : {}), missing: pending ? 0 : Math.max(0, reward.cost - balance.available) };
    });

  const orders = [...redemptions]
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || b.requestedAt.getTime() - a.requestedAt.getTime())
    .map((redemption): ShopOrder => {
      const reward = byId.get(redemption.rewardId);
      return { redemption, ...(reward ? { reward } : {}) };
    });

  return { balance, timezone, today: deps.clock.today(timezone), items, orders };
}
