import type { ChildId, FamilyId, GuardianId, RedemptionId, RewardId } from "./ids";

/** Experiência da família trocável por peças. */
export interface Reward {
  id: RewardId;
  familyId: FamilyId;
  /** Até 60 caracteres. */
  title: string;
  icon: string;
  /** De 1 a 500 peças. */
  cost: number;
  /** "Vira selo de família": a troca realizada dá o selo a todas as crianças da família. */
  familySeal: boolean;
  /** Arquivada sai da loja; nada é apagado e os pedidos que existem continuam. */
  archivedAt?: Date;
}

export const REWARD_LIMITS = { titleMax: 60, costMin: 1, costMax: 500 } as const;

export type RedemptionStatus = "aguardando" | "combinada" | "realizada" | "recusada" | "cancelada";

export interface Redemption {
  id: RedemptionId;
  rewardId: RewardId;
  childId: ChildId;
  /** Copiado da experiência no pedido: mudar o custo depois não muda o pedido. */
  cost: number;
  status: RedemptionStatus;
  requestedAt: Date;
  decidedBy?: GuardianId;
  decidedAt?: Date;
  /** O dia combinado (AAAA-MM-DD), opcional. */
  scheduledFor?: string;
  completedBy?: GuardianId;
  completedAt?: Date;
  cancelledAt?: Date;
}
