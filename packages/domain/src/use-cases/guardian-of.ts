import type { Guardian, GuardianId } from "../entities";
import { DomainError } from "../errors";
import type { GuardianRepository } from "../ports";

export async function guardianOf(deps: { guardians: GuardianRepository }, guardianId: GuardianId): Promise<Guardian> {
  const guardian = await deps.guardians.findById(guardianId);
  if (!guardian) throw new DomainError("nao_encontrado", "Responsável não encontrado");
  return guardian;
}
