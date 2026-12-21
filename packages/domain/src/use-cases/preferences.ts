import { DEFAULT_GUARDIAN_PREFERENCES, preferenceErrors, type AccessibilityPreferences, type Child, type ChildId, type GuardianId, type GuardianPreferences } from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, GuardianRepository } from "../ports";
import { guardianOf } from "./guardian-of";

const GUARDIAN_KEYS = Object.keys(DEFAULT_GUARDIAN_PREFERENCES);

function validate(changes: Partial<AccessibilityPreferences>): void {
  const errors = preferenceErrors(changes);
  if (Object.keys(errors).length > 0) throw new DomainError("dados_invalidos", "Confira as preferências", { fields: errors });
}

/**
 * Preferências da criança, gravadas a cada mudança. O campo ausente não muda.
 */
export async function updatePreferences(
  deps: { children: ChildRepository; guardians: GuardianRepository },
  input: { guardianId: GuardianId; childId: ChildId; changes: Partial<AccessibilityPreferences> },
): Promise<Child> {
  validate(input.changes);
  const [guardian, child] = await Promise.all([guardianOf(deps, input.guardianId), deps.children.findById(input.childId)]);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  if (child.familyId !== guardian.familyId) throw new DomainError("fora_da_familia", "Criança de outra família");
  const updated: Child = { ...child, preferences: { ...child.preferences, ...input.changes } };
  await deps.children.save(updated, input.guardianId);
  return updated;
}

/** Preferências da área dos pais: cada responsável muda só as próprias. */
export async function updateGuardianPreferences(
  deps: { guardians: GuardianRepository },
  input: { guardianId: GuardianId; changes: Partial<GuardianPreferences> },
): Promise<GuardianPreferences> {
  const unknown = Object.keys(input.changes).filter((key) => !GUARDIAN_KEYS.includes(key));
  if (unknown.length > 0) throw new DomainError("dados_invalidos", "Preferência só da criança", { fields: Object.fromEntries(unknown.map((k) => [k, "Preferência só da criança"])) });
  validate(input.changes);
  const guardian = await guardianOf(deps, input.guardianId);
  const preferences = { ...DEFAULT_GUARDIAN_PREFERENCES, ...guardian.preferences, ...input.changes };
  await deps.guardians.savePreferences(guardian.id, preferences);
  return preferences;
}
