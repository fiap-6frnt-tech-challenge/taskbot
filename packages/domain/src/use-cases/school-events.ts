import {
  compareSchoolEvents,
  SCHOOL_EVENT_KINDS,
  SCHOOL_EVENT_LIMITS,
  type GuardianId,
  type SchoolEvent,
  type SchoolEventId,
} from "../entities";
import { DomainError } from "../errors";
import type { ChildRepository, Clock, FamilyRepository, GuardianRepository, IdGenerator, SchoolEventRepository } from "../ports";
import { isIsoDate } from "./dates";
import { guardianOf } from "./guardian-of";

export interface SchoolEventDeps {
  schoolEvents: SchoolEventRepository;
  children: ChildRepository;
  families: FamilyRepository;
  guardians: GuardianRepository;
  clock: Clock;
  ids: IdGenerator;
}

export type SchoolEventFields = Pick<SchoolEvent, "childId" | "kind" | "title" | "date" | "time">;

async function familyOf(deps: SchoolEventDeps, guardianId: GuardianId) {
  const guardian = await guardianOf(deps, guardianId);
  const family = await deps.families.findById(guardian.familyId);
  if (!family) throw new DomainError("nao_encontrado", "Família não encontrada");
  return { familyId: family.id, today: deps.clock.today(family.timezone) };
}

async function validate(deps: SchoolEventDeps, familyId: string, today: string, fields: SchoolEventFields, previous?: SchoolEvent): Promise<SchoolEventFields> {
  const title = fields.title.trim();
  const errors: Record<string, string> = {};
  const child = await deps.children.findById(fields.childId);
  if (!child) errors.childId = "Escolha a criança";
  else if (child.familyId !== familyId) throw new DomainError("fora_da_familia", "Criança de outra família");
  if (!SCHOOL_EVENT_KINDS.includes(fields.kind)) errors.kind = "Escolha prova, entrega ou evento";
  if (!title || title.length > SCHOOL_EVENT_LIMITS.titleMax) errors.title = `Use de 1 a ${SCHOOL_EVENT_LIMITS.titleMax} caracteres`;
  if (!isIsoDate(fields.date)) errors.date = "Confira a data";
  else if (fields.date !== previous?.date && fields.date < today) errors.date = "Escolha hoje ou uma data futura";
  if (fields.time !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(fields.time)) errors.time = "Confira o horário";
  if (Object.keys(errors).length > 0) throw new DomainError("dados_invalidos", "Confira os dados do compromisso", { fields: errors });
  return { childId: fields.childId, kind: fields.kind, title, date: fields.date, time: fields.time };
}

export async function createSchoolEvent(deps: SchoolEventDeps, input: { guardianId: GuardianId } & SchoolEventFields): Promise<SchoolEvent> {
  const { familyId, today } = await familyOf(deps, input.guardianId);
  const event: SchoolEvent = { id: deps.ids.next(), familyId, ...(await validate(deps, familyId, today, input)) };
  await deps.schoolEvents.save(event, input.guardianId);
  return event;
}

/** `time: undefined` tira o horário; o campo ausente não muda. */
export async function updateSchoolEvent(
  deps: SchoolEventDeps,
  input: { guardianId: GuardianId; eventId: SchoolEventId; changes: Partial<SchoolEventFields> },
): Promise<SchoolEvent> {
  const [{ familyId, today }, event] = await Promise.all([familyOf(deps, input.guardianId), deps.schoolEvents.findById(input.eventId)]);
  if (!event) throw new DomainError("nao_encontrado", "Compromisso não encontrado");
  if (event.familyId !== familyId) throw new DomainError("fora_da_familia", "Compromisso de outra família");
  const updated: SchoolEvent = { ...event, ...(await validate(deps, familyId, today, { ...event, ...input.changes }, event)) };
  await deps.schoolEvents.save(updated, input.guardianId);
  return updated;
}

/** Apagar de novo, ou apagar o que outro responsável já tirou, não é erro. */
export async function deleteSchoolEvent(deps: SchoolEventDeps, input: { guardianId: GuardianId; eventId: SchoolEventId }): Promise<void> {
  const [{ familyId }, event] = await Promise.all([familyOf(deps, input.guardianId), deps.schoolEvents.findById(input.eventId)]);
  if (!event) return;
  if (event.familyId !== familyId) throw new DomainError("fora_da_familia", "Compromisso de outra família");
  await deps.schoolEvents.remove(event.id, input.guardianId);
}

export async function listUpcomingSchoolEvents(deps: SchoolEventDeps, input: { guardianId: GuardianId }): Promise<{ today: string; events: SchoolEvent[] }> {
  const { familyId, today } = await familyOf(deps, input.guardianId);
  return { today, events: (await deps.schoolEvents.listByFamilyFrom(familyId, today)).sort(compareSchoolEvents) };
}
