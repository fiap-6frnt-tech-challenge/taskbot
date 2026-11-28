import type { ChildId, FamilyId, GuardianId, RedemptionId, RewardId } from "./ids";

/** Experiência da família trocável por peças. */
export interface Reward {
  id: RewardId;
  familyId: FamilyId;
  title: string;
  icon: string;
  cost: number;
  active: boolean;
}

export type RedemptionStatus = "pendente" | "aprovado" | "recusado";

export interface Redemption {
  id: RedemptionId;
  rewardId: RewardId;
  childId: ChildId;
  cost: number;
  status: RedemptionStatus;
  requestedAt: Date;
  decidedBy?: GuardianId;
  decidedAt?: Date;
}
