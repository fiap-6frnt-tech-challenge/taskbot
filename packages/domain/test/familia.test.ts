import { describe, expect, it } from "vitest";
import {
  acceptInvite,
  createChild,
  createSchoolEvent,
  deleteSchoolEvent,
  getFamilyOverview,
  getMyDay,
  getRobotPanel,
  getWeekBoard,
  inviteGuardian,
  isIsoDate,
  listUpcomingSchoolEvents,
  revokeInvite,
  setChildPin,
  updateChild,
  updateSchoolEvent,
  type ChildFields,
  type SchoolEvent,
} from "../src";
import { createInMemoryDeps, familiaSouza, lancamentosDemo, lia, responsaveis, theo } from "../src/testing";

const [ana, caio] = responsaveis as [(typeof responsaveis)[number], (typeof responsaveis)[number]];
const guardianId = ana.id;
const bia = { id: "resp-bia", familyId: "fam-lima", name: "Bia", email: "bia@example.com" };
const quinta = new Date("2026-12-03T18:00:00Z");
const HORA = 60 * 60 * 1000;

const setup = (schoolEvents: SchoolEvent[] = []) =>
  createInMemoryDeps({
    families: [familiaSouza, { ...familiaSouza, id: "fam-lima", name: "Família Lima" }],
    children: [lia, theo],
    guardians: [...responsaveis, bia],
    ledger: lancamentosDemo,
    schoolEvents,
    now: quinta,
  });

const nina: ChildFields = { name: " Nina ", birthDate: new Date(2019, 5, 1), robotName: " Pipoca ", robotColor: "pessego" };

describe("crianças", () => {
  it("cadastra com o robô, sem guardar o que não foi informado, e registra no histórico", async () => {
    const deps = setup();
    const crianca = await createChild(deps, { guardianId, ...nina });
    expect(await deps.children.findById(crianca.id)).toMatchObject({ familyId: familiaSouza.id, name: "Nina", robotName: "Pipoca", robotColor: "pessego" });
    expect(crianca.interfaceOverride).toBeUndefined();
    expect(crianca.schoolYear).toBeUndefined();
    expect((await deps.history.list(familiaSouza.id))[0]).toMatchObject({ action: "criar", entity: "children", guardianId, childId: crianca.id });
  });

  it.each([
    ["name", { name: "  " }],
    ["robotName", { robotName: "R".repeat(21) }],
    ["robotColor", { robotColor: "verde" as ChildFields["robotColor"] }],
    ["schoolYear", { schoolYear: "x".repeat(41) }],
    ["birthDate", { birthDate: new Date(2026, 11, 4) }],
    ["birthDate", { birthDate: new Date(2007, 11, 3) }],
    ["birthDate", { birthDate: new Date(Number.NaN) }],
  ])("recusa %s inválido", async (campo, mudanca) => {
    const deps = setup();
    await expect(createChild(deps, { guardianId, ...nina, ...mudanca })).rejects.toMatchObject({ code: "dados_invalidos", details: { fields: { [campo]: expect.any(String) } } });
    expect(await deps.children.listByFamily(familiaSouza.id)).toHaveLength(2);
  });

  it("fixa a interface e volta para a automática sem mexer no resto", async () => {
    const deps = setup();
    expect(await updateChild(deps, { guardianId, childId: lia.id, changes: { interfaceOverride: "laboratorio" } })).toEqual({ ...lia, interfaceOverride: "laboratorio" });
    expect((await getMyDay(deps, { childId: lia.id })).mode).toBe("laboratorio");
    await updateChild(deps, { guardianId, childId: lia.id, changes: { interfaceOverride: undefined } });
    expect((await getMyDay(deps, { childId: lia.id })).mode).toBe("atelie");
    expect((await deps.history.list(familiaSouza.id)).map((h) => h.data)).toEqual([
      { antes: { interface_override: "laboratorio" }, depois: { interface_override: null } },
      { antes: { interface_override: null }, depois: { interface_override: "laboratorio" } },
    ]);
  });

  it("quem passou de 18 anos continua editável, mas a data nova é conferida", async () => {
    const deps = setup();
    await deps.children.save({ ...theo, birthDate: new Date(2006, 0, 1) });
    await expect(updateChild(deps, { guardianId, childId: theo.id, changes: { robotName: "T-15" } })).resolves.toMatchObject({ robotName: "T-15" });
    await expect(updateChild(deps, { guardianId, childId: theo.id, changes: { birthDate: new Date(2005, 0, 1) } })).rejects.toMatchObject({ code: "dados_invalidos" });
  });

  it("o nome e a cor do robô chegam ao painel", async () => {
    const deps = setup();
    await updateChild(deps, { guardianId, childId: lia.id, changes: { robotName: "Pipoca", robotColor: "aqua" } });
    expect(await getRobotPanel(deps, { familyId: familiaSouza.id, childId: lia.id })).toMatchObject({ name: "Pipoca", color: "aqua" });
    expect((await getWeekBoard(deps, { familyId: familiaSouza.id })).map((c) => c.robotColor)).toEqual(["aqua", "aqua"]);
  });

  it("troca o PIN, e só o novo entra", async () => {
    const deps = setup();
    await setChildPin(deps, { guardianId, childId: lia.id, pin: "1234" });
    await setChildPin(deps, { guardianId, childId: lia.id, pin: "4321" });
    expect(await deps.childSession.signIn(lia.id, "1234")).toMatchObject({ ok: false });
    expect(await deps.childSession.signIn(lia.id, "4321")).toMatchObject({ ok: true });
    for (const pin of ["123", "12345", "12a4", ""]) {
      await expect(setChildPin(deps, { guardianId, childId: lia.id, pin })).rejects.toMatchObject({ code: "dados_invalidos", details: { fields: { pin: expect.any(String) } } });
    }
  });

  it("responsável de outra família não edita nem troca o PIN", async () => {
    const deps = setup();
    await expect(updateChild(deps, { guardianId: bia.id, childId: lia.id, changes: { name: "Outra" } })).rejects.toMatchObject({ code: "fora_da_familia" });
    await expect(setChildPin(deps, { guardianId: bia.id, childId: lia.id, pin: "0000" })).rejects.toMatchObject({ code: "fora_da_familia" });
  });
});

describe("convite para outro responsável", () => {
  const conta = { guardianId: "resp-cida", email: "Cida@Example.com", name: " Cida " };

  it("a pessoa convidada aceita pelo código e passa a ser responsável", async () => {
    const deps = setup();
    const convite = await inviteGuardian(deps, { guardianId, email: " cida@example.com " });
    expect(convite.code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
    expect(convite.expiresAt.getTime() - convite.createdAt.getTime()).toBe(48 * HORA);
    expect((await getFamilyOverview(deps, { guardianId })).invites).toMatchObject([{ status: "enviado", invite: { email: "cida@example.com" } }]);

    expect(await acceptInvite(deps, { ...conta, code: ` ${convite.code.toLowerCase()} ` })).toBe(familiaSouza.id);
    const familia = await getFamilyOverview(deps, { guardianId: conta.guardianId });
    expect(familia.guardians.map((g) => g.name)).toEqual(["Ana", "Caio", "Cida"]);
    expect(familia.invites).toEqual([]);
    expect(familia.activity.map((a) => a.action)).toEqual(["aceitar_convite", "convidar"]);
  });

  it("convidar de novo devolve o convite que vale; vencido, gera outro e a lista mostra só o último", async () => {
    const deps = setup();
    const primeiro = await inviteGuardian(deps, { guardianId, email: "cida@example.com" });
    expect(await inviteGuardian(deps, { guardianId: caio.id, email: "CIDA@example.com" })).toEqual(primeiro);
    deps.setNow(new Date(quinta.getTime() + 48 * HORA));
    expect((await getFamilyOverview(deps, { guardianId })).invites).toMatchObject([{ status: "vencido" }]);
    const segundo = await inviteGuardian(deps, { guardianId, email: "cida@example.com" });
    expect(segundo.id).not.toBe(primeiro.id);
    expect((await getFamilyOverview(deps, { guardianId })).invites).toMatchObject([{ status: "enviado", invite: { id: segundo.id } }]);
  });

  it("recusa e-mail incompleto e quem já é responsável", async () => {
    const deps = setup();
    await expect(inviteGuardian(deps, { guardianId, email: "cida@example" })).rejects.toMatchObject({ code: "dados_invalidos", details: { fields: { email: expect.any(String) } } });
    await expect(inviteGuardian(deps, { guardianId, email: "CAIO@example.com" })).rejects.toMatchObject({ code: "acao_nao_permitida", details: { motivo: "ja_e_responsavel" } });
    expect(await deps.invites.list(familiaSouza.id)).toEqual([]);
  });

  it("cada motivo de recusa chega à tela", async () => {
    const deps = setup();
    const { code } = await inviteGuardian(deps, { guardianId, email: "cida@example.com" });
    await expect(acceptInvite(deps, { ...conta, code: "ZZZZZZZZ" })).rejects.toMatchObject({ code: "nao_encontrado" });
    await expect(acceptInvite(deps, { ...conta, email: "outra@example.com", code })).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "outro_email" } });
    await expect(acceptInvite(deps, { ...conta, guardianId: caio.id, code })).rejects.toMatchObject({ code: "acao_nao_permitida", details: { motivo: "ja_tem_familia" } });
    deps.setNow(new Date(quinta.getTime() + 48 * HORA));
    await expect(acceptInvite(deps, { ...conta, code })).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "vencido" } });

    const novo = await inviteGuardian(deps, { guardianId, email: "cida@example.com" });
    await acceptInvite(deps, { ...conta, code: novo.code });
    await expect(acceptInvite(deps, { ...conta, guardianId: "outra-conta", code: novo.code })).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "usado" } });
  });

  it("o convite cancelado sai da lista e não entra mais", async () => {
    const deps = setup();
    const convite = await inviteGuardian(deps, { guardianId, email: "cida@example.com" });
    await revokeInvite(deps, { guardianId: caio.id, inviteId: convite.id });
    expect((await getFamilyOverview(deps, { guardianId })).invites).toEqual([]);
    await expect(acceptInvite(deps, { ...conta, code: convite.code })).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "revogado" } });
    await expect(revokeInvite(deps, { guardianId: bia.id, inviteId: convite.id })).rejects.toMatchObject({ code: "fora_da_familia" });
  });
});

describe("resumo da família", () => {
  it("traz idade, interface, peças e as últimas ações", async () => {
    const deps = setup();
    await updateChild(deps, { guardianId, childId: theo.id, changes: { interfaceOverride: "atelie" } });
    for (const nome of ["A", "B", "C"]) await updateChild(deps, { guardianId, childId: lia.id, changes: { robotName: nome } });
    const familia = await getFamilyOverview(deps, { guardianId });
    expect(familia.children.map((c) => [c.child.name, c.age, c.mode, c.pieces])).toEqual([["Lia", 8, "atelie", 12], ["Theo", 13, "atelie", 30]]);
    expect(familia.activity).toHaveLength(3);
  });
});

describe("agenda escolar", () => {
  const prova = { childId: theo.id, kind: "prova" as const, title: " Prova de Ciências ", date: "2026-12-04", time: "08:00" };

  it("o compromisso criado aparece no Meu dia e no painel da criança", async () => {
    const deps = setup();
    const evento = await createSchoolEvent(deps, { guardianId, ...prova });
    expect(evento).toMatchObject({ familyId: familiaSouza.id, title: "Prova de Ciências" });
    expect((await getMyDay(deps, { childId: theo.id })).schoolEvents).toEqual([evento]);
    expect((await getMyDay(deps, { childId: lia.id })).schoolEvents).toEqual([]);
    expect((await getWeekBoard(deps, { familyId: familiaSouza.id })).find((c) => c.childId === theo.id)?.schoolEvents).toEqual([evento]);
  });

  it("o Meu dia mostra de hoje até 6 dias à frente, em ordem", async () => {
    const deps = setup();
    for (const [title, date, time] of [["Sexto dia", "2026-12-09"], ["Sétimo dia", "2026-12-10"], ["Às 10h", "2026-12-04", "10:00"], ["Sem horário", "2026-12-04"], ["Hoje", "2026-12-03"]] as const) {
      await createSchoolEvent(deps, { guardianId, ...prova, title, date, time });
    }
    expect((await getMyDay(deps, { childId: theo.id })).schoolEvents.map((e) => e.title)).toEqual(["Hoje", "Sem horário", "Às 10h", "Sexto dia"]);
    expect((await listUpcomingSchoolEvents(deps, { guardianId })).events.map((e) => e.title)).toEqual(["Hoje", "Sem horário", "Às 10h", "Sexto dia", "Sétimo dia"]);
  });

  it.each([
    ["childId", { childId: "ninguem" }],
    ["title", { title: " " }],
    ["kind", { kind: "festa" as SchoolEvent["kind"] }],
    ["date", { date: "2026-02-30" }],
    ["date", { date: "2026-12-02" }],
    ["time", { time: "25:00" }],
  ])("recusa %s inválido", async (campo, mudanca) => {
    const deps = setup();
    await expect(createSchoolEvent(deps, { guardianId, ...prova, ...mudanca })).rejects.toMatchObject({ code: "dados_invalidos", details: { fields: { [campo]: expect.any(String) } } });
  });

  it("muda de criança, tira o horário e mantém a data que já passou", async () => {
    const deps = setup();
    const evento = await createSchoolEvent(deps, { guardianId, ...prova });
    expect(await updateSchoolEvent(deps, { guardianId: caio.id, eventId: evento.id, changes: { childId: lia.id, time: undefined } })).toMatchObject({ childId: lia.id, date: evento.date, time: undefined });
    deps.setNow(new Date("2026-12-10T18:00:00Z"));
    await expect(updateSchoolEvent(deps, { guardianId, eventId: evento.id, changes: { title: "Prova adiada" } })).resolves.toMatchObject({ title: "Prova adiada" });
    await expect(updateSchoolEvent(deps, { guardianId, eventId: evento.id, changes: { date: "2026-12-05" } })).rejects.toMatchObject({ code: "dados_invalidos" });
  });

  it("apagar registra uma vez só, e repetir não é erro", async () => {
    const deps = setup();
    const evento = await createSchoolEvent(deps, { guardianId, ...prova });
    await expect(deleteSchoolEvent(deps, { guardianId: bia.id, eventId: evento.id })).rejects.toMatchObject({ code: "fora_da_familia" });
    await deleteSchoolEvent(deps, { guardianId, eventId: evento.id });
    await deleteSchoolEvent(deps, { guardianId: caio.id, eventId: evento.id });
    const historico = await deps.history.list(familiaSouza.id);
    expect(historico.map((h) => [h.action, h.guardianId])).toEqual([["apagar", guardianId], ["criar", guardianId]]);
    expect(historico[0]).toMatchObject({ entity: "school_events", data: { antes: { title: "Prova de Ciências" } } });
  });

  it("não aceita criança nem compromisso de outra família", async () => {
    const deps = setup();
    const evento = await createSchoolEvent(deps, { guardianId, ...prova });
    await expect(createSchoolEvent(deps, { guardianId: bia.id, ...prova })).rejects.toMatchObject({ code: "fora_da_familia" });
    await expect(updateSchoolEvent(deps, { guardianId: bia.id, eventId: evento.id, changes: { title: "Outro" } })).rejects.toMatchObject({ code: "fora_da_familia" });
  });
});

it("isIsoDate só aceita datas que existem", () => {
  expect(["2026-12-31", "2028-02-29"].every(isIsoDate)).toBe(true);
  expect(["2026-02-29", "2026-13-01", "0018-04-12", "12/04/2018", ""].some(isIsoDate)).toBe(false);
});
