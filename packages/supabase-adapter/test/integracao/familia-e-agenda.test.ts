import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  acceptInvite, addDays, createChild, createSchoolEvent, deleteSchoolEvent, getFamilyOverview, getMyDay, getWeekBoard, inviteGuardian, revokeInvite,
  setChildPin, updateChild, updateSchoolEvent, type Child, type GuardianInvite,
} from "@taskbot/domain";
import { emailDeTeste, entrarComo, hoje, limpar, novaConta, novaFamilia, PIN, servico, type Conta, type Responsavel } from "./apoio";

let ana: Responsavel;
let lia: Child;
let theo: Child;

beforeAll(async () => {
  ana = await novaFamilia("Ana");
  lia = await createChild(ana.deps, { guardianId: ana.id, name: "Lia", birthDate: new Date(2018, 3, 12), robotName: "Faísca", robotColor: "rosa", schoolYear: "3º ano · Fund. I" });
  theo = await createChild(ana.deps, { guardianId: ana.id, name: "Theo", birthDate: new Date(2013, 8, 2), interfaceOverride: "atelie", robotName: "T-14", robotColor: "aqua" });
  for (const { id } of [lia, theo]) await setChildPin(ana.deps, { guardianId: ana.id, childId: id, pin: PIN });
});
afterAll(limpar);

describe("crianças", () => {
  it("o cadastro volta do banco como foi gravado", async () => {
    expect(await ana.deps.children.listByFamily(ana.familyId)).toEqual([theo, { ...lia, interfaceOverride: undefined }]);
  });

  it("editar muda só o que mudou, e o histórico guarda quem foi", async () => {
    await updateChild(ana.deps, { guardianId: ana.id, childId: theo.id, changes: { interfaceOverride: undefined, robotColor: "pessego" } });
    expect(await ana.deps.children.findById(theo.id)).toMatchObject({ name: "Theo", robotName: "T-14", robotColor: "pessego" });
    expect((await ana.deps.history.list(ana.familyId, { limit: 1 }))[0]).toMatchObject({
      action: "editar", entity: "children", guardianId: ana.id, childId: theo.id,
      data: { antes: { interface_override: "atelie", robot_color: "aqua" }, depois: { interface_override: null, robot_color: "pessego" } },
    });
  });

  it("o banco recusa robô sem nome", async () => {
    const { error } = await ana.db.from("children").update({ robot_name: " " }).eq("id", lia.id);
    expect(error?.code).toBe("23514");
  });
});

describe("convite", () => {
  const aceitar = (conta: Conta, convite: GuardianInvite) => acceptInvite(conta.deps, { guardianId: conta.id, email: conta.email, name: conta.nome, code: convite.code });
  const convidar = (email: string) => inviteGuardian(ana.deps, { guardianId: ana.id, email });

  it("quem recebe o código entra na família com as mesmas permissões", async () => {
    const caio = await novaConta("Caio");
    const convite = await convidar(caio.email);
    expect(await convidar(caio.email.toUpperCase())).toEqual(convite);
    expect(await aceitar(caio, convite)).toBe(ana.familyId);

    const familia = await getFamilyOverview(caio.deps, { guardianId: caio.id });
    expect(familia.guardians.map((g) => g.name)).toEqual(["Ana", "Caio"]);
    expect(familia.children.map((c) => c.child.name)).toEqual(["Theo", "Lia"]);
    expect(familia.invites).toEqual([]);
    expect(familia.activity.map((a) => a.action)).toEqual(["aceitar_convite", "convidar", "editar"]);
    await expect(updateChild(caio.deps, { guardianId: caio.id, childId: lia.id, changes: { robotName: "Pipoca" } })).resolves.toMatchObject({ robotName: "Pipoca" });
    await expect(convidar(caio.email)).rejects.toMatchObject({ code: "acao_nao_permitida", details: { motivo: "ja_e_responsavel" } });

    const outra = await novaConta("Outra");
    await servico`update public.guardian_invites set email = ${outra.email} where id = ${convite.id}`;
    await expect(aceitar(outra, convite)).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "usado" } });
  });

  it("vencido, cancelado, com outro e-mail ou com código errado, cada um com o seu motivo", async () => {
    const cida = await novaConta("Cida");
    const deOutra = await convidar(emailDeTeste("Outra"));
    await expect(aceitar(cida, deOutra)).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "outro_email" } });
    await expect(aceitar(cida, { ...deOutra, code: "ZZZZZZZZ" })).rejects.toMatchObject({ code: "nao_encontrado" });

    const vencido = await convidar(cida.email);
    await servico`update public.guardian_invites set expires_at = now() where id = ${vencido.id}`;
    await expect(aceitar(cida, vencido)).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "vencido" } });

    const cancelado = await convidar(cida.email);
    expect(cancelado.id).not.toBe(vencido.id);
    await revokeInvite(ana.deps, { guardianId: ana.id, inviteId: cancelado.id });
    await expect(aceitar(cida, cancelado)).rejects.toMatchObject({ code: "convite_invalido", details: { motivo: "revogado" } });
    await expect(aceitar({ ...cida, ...ana, nome: "Ana" }, cancelado)).rejects.toMatchObject({ code: "acao_nao_permitida", details: { motivo: "ja_tem_familia" } });
  });
});

describe("agenda escolar", () => {
  it("o compromisso criado pelo responsável aparece no Meu dia da criança e no painel", async () => {
    const sessao = await entrarComo("Theo", theo.id);
    const evento = await createSchoolEvent(ana.deps, { guardianId: ana.id, childId: theo.id, kind: "prova", title: "Prova de Ciências", date: hoje(), time: "08:00" });
    expect((await getMyDay(sessao.deps, { childId: theo.id })).schoolEvents).toEqual([evento]);
    expect((await getWeekBoard(ana.deps, { familyId: ana.familyId })).find((c) => c.childId === theo.id)?.schoolEvents).toEqual([evento]);

    await updateSchoolEvent(ana.deps, { guardianId: ana.id, eventId: evento.id, changes: { date: addDays(hoje(), 6), time: undefined } });
    const [mudado] = (await getMyDay(sessao.deps, { childId: theo.id })).schoolEvents;
    expect(mudado).toMatchObject({ id: evento.id, date: addDays(hoje(), 6) });
    expect(mudado?.time).toBeUndefined();

    await deleteSchoolEvent(ana.deps, { guardianId: ana.id, eventId: evento.id });
    await deleteSchoolEvent(ana.deps, { guardianId: ana.id, eventId: evento.id });
    expect((await getMyDay(sessao.deps, { childId: theo.id })).schoolEvents).toEqual([]);
    expect((await ana.deps.history.list(ana.familyId, { limit: 3 })).map((h) => [h.action, h.entity, h.guardianId])).toEqual([
      ["apagar", "school_events", ana.id], ["editar", "school_events", ana.id], ["criar", "school_events", ana.id],
    ]);
  });

  it("outra família não alcança o compromisso", async () => {
    const bia = await novaFamilia("Bia");
    const evento = await createSchoolEvent(ana.deps, { guardianId: ana.id, childId: lia.id, kind: "evento", title: "Feira", date: hoje() });
    await expect(updateSchoolEvent(bia.deps, { guardianId: bia.id, eventId: evento.id, changes: { title: "Outra" } })).rejects.toMatchObject({ code: "nao_encontrado" });
    await deleteSchoolEvent(bia.deps, { guardianId: bia.id, eventId: evento.id });
    expect(await ana.deps.schoolEvents.findById(evento.id)).toEqual(evento);
  });
});

describe("histórico", () => {
  it("filtra por criança, quem fez, tipo e período, e pagina pelo id sem repetir", async () => {
    const tudo = await ana.deps.history.list(ana.familyId);
    const ids = async (filtro: Parameters<typeof ana.deps.history.list>[1]) => (await ana.deps.history.list(ana.familyId, filtro)).map((h) => h.id);
    expect(tudo.length).toBeGreaterThan(3);
    expect(await ids({ childId: lia.id })).toEqual(tudo.filter((h) => h.childId === lia.id).map((h) => h.id));
    expect(await ids({ actor: { guardianId: ana.id } })).toEqual(tudo.filter((h) => h.guardianId === ana.id).map((h) => h.id));
    expect(await ids({ entities: ["school_events"] })).toEqual(tudo.filter((h) => h.entity === "school_events").map((h) => h.id));
    expect(await ids({ since: new Date(Date.now() + 60_000) })).toEqual([]);
    const pagina = await ids({ limit: 2 });
    expect([...pagina, ...(await ids({ before: pagina[1] }))]).toEqual(tudo.map((h) => h.id));
  });
});
