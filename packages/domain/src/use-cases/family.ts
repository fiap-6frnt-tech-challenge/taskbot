import {
  ageOn,
  CHILD_LIMITS,
  DEFAULT_PREFERENCES,
  interfaceModeForAge,
  ROBOT_COLORS,
  type Child,
  type ChildId,
  type Family,
  type FamilyId,
  type Guardian,
  type GuardianId,
  type InterfaceMode,
} from "../entities";
import { DomainError } from "../errors";
import type {
  ActivityEntry,
  ChildRepository,
  ChildSessionCommands,
  Clock,
  FamilyRepository,
  GuardianInvite,
  GuardianRepository,
  HistoryRepository,
  IdGenerator,
  InviteCommands,
} from "../ports";
import { getBalance, type BalanceDeps } from "./balance";
import { fromIsoDate, toIsoDate } from "./dates";
import { guardianOf } from "./guardian-of";

export interface ChildDeps {
  children: ChildRepository;
  families: FamilyRepository;
  guardians: GuardianRepository;
  clock: Clock;
  ids: IdGenerator;
}

export type ChildFields = Pick<Child, "name" | "birthDate" | "interfaceOverride" | "robotName" | "robotColor" | "schoolYear">;

async function familyToday(deps: Pick<ChildDeps, "families" | "clock">, familyId: FamilyId): Promise<string> {
  const family = await deps.families.findById(familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  return deps.clock.today(family.timezone);
}

function isValidBirthDate(birthDate: Date, today: string): boolean {
  if (Number.isNaN(birthDate.getTime()) || toIsoDate(birthDate) > today) return false;
  return ageOn(birthDate, fromIsoDate(today)) <= CHILD_LIMITS.ageMax;
}

export const isValidPin = (pin: string): boolean => /^\d{4}$/.test(pin);

const normalize = (fields: ChildFields): ChildFields => ({
  name: fields.name.trim(),
  birthDate: fields.birthDate,
  interfaceOverride: fields.interfaceOverride,
  robotName: fields.robotName.trim(),
  robotColor: fields.robotColor,
  schoolYear: fields.schoolYear?.trim() || undefined,
});

/** Campo → mensagem, para conferir várias crianças antes de gravar a primeira. Vazio quando está tudo certo. */
export function childFieldErrors(fields: ChildFields, today: string, previous?: Child): Record<string, string> {
  const { name, birthDate, robotName, robotColor, schoolYear } = normalize(fields);
  const errors: Record<string, string> = {};
  if (!name || name.length > CHILD_LIMITS.nameMax) errors.name = `Use de 1 a ${CHILD_LIMITS.nameMax} caracteres`;
  if (!robotName || robotName.length > CHILD_LIMITS.robotNameMax) errors.robotName = `Use de 1 a ${CHILD_LIMITS.robotNameMax} caracteres`;
  if (!ROBOT_COLORS.includes(robotColor)) errors.robotColor = "Escolha uma das cores";
  if (schoolYear && schoolYear.length > CHILD_LIMITS.schoolYearMax) errors.schoolYear = `Use até ${CHILD_LIMITS.schoolYearMax} caracteres`;
  // Quem fez 19 anos continua editável: a idade só é conferida quando a data muda
  const birthDateChanged = !previous || toIsoDate(previous.birthDate) !== toIsoDate(birthDate);
  if (birthDateChanged && !isValidBirthDate(birthDate, today)) errors.birthDate = `Use uma data de nascimento de até ${CHILD_LIMITS.ageMax} anos`;
  return errors;
}

function validate(fields: ChildFields, today: string, previous?: Child): ChildFields {
  const errors = childFieldErrors(fields, today, previous);
  if (Object.keys(errors).length > 0) throw new DomainError("dados_invalidos", "Confira os dados da criança", { fields: errors });
  return normalize(fields);
}

async function childOfFamily(deps: ChildDeps, guardianId: GuardianId, childId: ChildId) {
  const [guardian, child] = await Promise.all([guardianOf(deps, guardianId), deps.children.findById(childId)]);
  if (!child) throw new DomainError("nao_encontrado", "Criança não encontrada");
  if (child.familyId !== guardian.familyId) throw new DomainError("fora_da_familia", "Criança de outra família");
  return child;
}

export async function createChild(deps: ChildDeps, input: { guardianId: GuardianId } & ChildFields): Promise<Child> {
  const { familyId } = await guardianOf(deps, input.guardianId);
  const fields = validate(input, await familyToday(deps, familyId));
  const child: Child = { id: deps.ids.next(), familyId, preferences: DEFAULT_PREFERENCES, ...fields };
  await deps.children.save(child, input.guardianId);
  return child;
}

/** `interfaceOverride: undefined` volta a seguir a idade e `schoolYear: undefined` apaga o ano; o campo ausente não muda. */
export async function updateChild(
  deps: ChildDeps,
  input: { guardianId: GuardianId; childId: ChildId; changes: Partial<ChildFields> },
): Promise<Child> {
  const child = await childOfFamily(deps, input.guardianId, input.childId);
  const fields = validate({ ...child, ...input.changes }, await familyToday(deps, child.familyId), child);
  const updated: Child = { ...child, ...fields };
  await deps.children.save(updated, input.guardianId);
  return updated;
}

export async function setChildPin(
  deps: ChildDeps & { childSession: ChildSessionCommands },
  input: { guardianId: GuardianId; childId: ChildId; pin: string },
): Promise<void> {
  await childOfFamily(deps, input.guardianId, input.childId);
  if (!isValidPin(input.pin)) throw new DomainError("dados_invalidos", "O PIN tem 4 números", { fields: { pin: "Use 4 números" } });
  await deps.childSession.setPin(input.guardianId, input.childId, input.pin);
}

/** Quem exclui escreve o nome: a exclusão não tem volta. */
function confirmName(confirmation: string, name: string) {
  const plain = (text: string) => text.trim().toLocaleLowerCase("pt-BR");
  if (plain(confirmation) !== plain(name)) {
    throw new DomainError("dados_invalidos", "O nome escrito não confere", { fields: { confirmation: "Escreva o nome como está no cadastro" } });
  }
}

export async function deleteChild(deps: ChildDeps, input: { guardianId: GuardianId; childId: ChildId; confirmation: string }): Promise<void> {
  const child = await childOfFamily(deps, input.guardianId, input.childId);
  confirmName(input.confirmation, child.name);
  await deps.children.remove(child.id, input.guardianId);
}

/** Leva junto as contas de todos os responsáveis. */
export async function deleteFamily(
  deps: Pick<ChildDeps, "families" | "guardians">,
  input: { guardianId: GuardianId; confirmation: string },
): Promise<void> {
  const { familyId } = await guardianOf(deps, input.guardianId);
  const family = await deps.families.findById(familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  confirmName(input.confirmation, family.name);
  await deps.families.remove(familyId, input.guardianId);
}

export interface InviteDeps {
  guardians: GuardianRepository;
  invites: InviteCommands;
  clock: Clock;
}

export type InviteStatus = "enviado" | "vencido" | "aceito" | "revogado";

export function inviteStatus(invite: GuardianInvite, now: Date): InviteStatus {
  if (invite.revokedAt) return "revogado";
  if (invite.acceptedAt) return "aceito";
  return invite.expiresAt <= now ? "vencido" : "enviado";
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Convidar de novo o mesmo e-mail devolve o convite que ainda vale. */
export async function inviteGuardian(deps: InviteDeps, input: { guardianId: GuardianId; email: string }): Promise<GuardianInvite> {
  const { familyId } = await guardianOf(deps, input.guardianId);
  if (!EMAIL.test(input.email.trim())) throw new DomainError("dados_invalidos", "Confira o e-mail", { fields: { email: "Use um e-mail completo" } });
  const [guardians, invites] = await Promise.all([deps.guardians.listByFamily(familyId), deps.invites.list(familyId)]);
  if (guardians.some((g) => sameEmail(g.email, input.email))) {
    throw new DomainError("acao_nao_permitida", "Essa pessoa já é responsável na família", { motivo: "ja_e_responsavel" });
  }
  const open = invites.find((i) => sameEmail(i.email, input.email) && inviteStatus(i, deps.clock.now()) === "enviado");
  return open ?? deps.invites.create(input.guardianId, input.email);
}

export async function revokeInvite(deps: InviteDeps, input: { guardianId: GuardianId; inviteId: string }): Promise<GuardianInvite> {
  return deps.invites.revoke(input.guardianId, input.inviteId);
}

/** A conta ainda não é de um responsável: `guardianId` é o id da conta, e o e-mail dela precisa ser o do convite. */
export async function acceptInvite(
  deps: Pick<InviteDeps, "invites">,
  input: { guardianId: GuardianId; email: string; name: string; code: string },
): Promise<FamilyId> {
  return deps.invites.accept({ ...input, name: input.name.trim(), code: input.code.trim().toUpperCase() });
}

export interface FamilyChild {
  child: Child;
  age: number;
  mode: InterfaceMode;
  pieces: number;
}

export interface FamilyOverview {
  family: Family;
  children: FamilyChild[];
  guardians: Guardian[];
  /** Só os que ainda esperam o aceite ou venceram sem ele. */
  invites: { invite: GuardianInvite; status: "enviado" | "vencido" }[];
  activity: ActivityEntry[];
}

export async function getFamilyOverview(
  deps: ChildDeps & InviteDeps & BalanceDeps & { history: HistoryRepository },
  input: { guardianId: GuardianId; activityLimit?: number },
): Promise<FamilyOverview> {
  const { familyId } = await guardianOf(deps, input.guardianId);
  const family = await deps.families.findById(familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  const [children, guardians, invites, activity] = await Promise.all([
    deps.children.listByFamily(familyId),
    deps.guardians.listByFamily(familyId),
    deps.invites.list(familyId),
    deps.history.list(familyId, { limit: input.activityLimit ?? 3, byGuardians: true }),
  ]);
  const today = fromIsoDate(deps.clock.today(family.timezone));
  const now = deps.clock.now();

  // invites vem do mais novo para o mais antigo: vale só o último de cada e-mail
  const seen = new Set(guardians.map((g) => g.email.toLowerCase()));
  const pending: FamilyOverview["invites"] = [];
  for (const invite of invites) {
    const email = invite.email.toLowerCase();
    if (seen.has(email)) continue;
    seen.add(email);
    const status = inviteStatus(invite, now);
    if (status === "enviado" || status === "vencido") pending.push({ invite, status });
  }

  return {
    family,
    children: await Promise.all(
      children.map(async (child) => {
        const age = ageOn(child.birthDate, today);
        return { child, age, mode: child.interfaceOverride ?? interfaceModeForAge(age), pieces: (await getBalance(deps, { childId: child.id })).pieces };
      }),
    ),
    guardians,
    invites: pending,
    activity,
  };
}
