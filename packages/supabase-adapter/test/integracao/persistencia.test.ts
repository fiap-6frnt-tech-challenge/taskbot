import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addDays, advanceStep, approveCompletion, completeRedemption, createReward, createTask, decideRedemption, getBalance, getMyDay, getSkillXp, getStatement, listTasks, requestRedemption, soundsEnabled, startTask, submitTask, toIsoDate, updateGuardianPreferences, updatePreferences } from "@taskbot/domain";
import { createSupabaseDeps } from "../../src";
import { cliente, hoje, limpar, novaCrianca, novaFamilia, novaTarefa, SENHA, type Crianca, type Responsavel } from "./apoio";

let ana: Responsavel;
let lia: Crianca;

beforeAll(async () => {
  ana = await novaFamilia("Ana");
  lia = await novaCrianca(ana, "Lia");
});
afterAll(limpar);

describe("persistência com o adaptador real", () => {
  it("criar, concluir, aprovar, trocar e o extrato, pelos casos de uso", async () => {
    const tarefa = await createTask(ana.deps, {
      guardianId: ana.id,
      task: {
        familyId: ana.familyId, childId: lia.id, title: "Arrumar a mochila", icon: "mochila", skill: "estudos",
        steps: [{ title: "Pegar o estojo" }, { title: "Fechar o zíper" }], recurrence: { kind: "diaria" }, period: "noite",
        confirmation: "responsavel", pieces: 4, freeOrder: false,
      },
    });
    expect(await listTasks(ana.deps, { guardianId: ana.id, childId: lia.id })).toEqual([expect.objectContaining({ id: tarefa.id, version: 1, updatedBy: ana.id })]);

    await startTask(lia.deps, { childId: lia.id, taskId: tarefa.id });
    await advanceStep(lia.deps, { childId: lia.id, taskId: tarefa.id, expectedStep: 0 });
    const enviada = await submitTask(lia.deps, { childId: lia.id, taskId: tarefa.id });
    expect(enviada).toMatchObject({ status: "aguardando", date: hoje(), stepIndex: 1, title: "Arrumar a mochila" });
    // Alerta de pendência: aberto enquanto ela existe, visto quando acaba (gatilho da S3-06)
    const alertaDe = async (kind: string, refId: string) => (await ana.deps.alerts.list(ana.familyId)).find((a) => a.kind === kind && a.refId === refId);
    expect((await alertaDe("aguardando", enviada.id))?.readAt).toBeUndefined();

    const feita = await approveCompletion(ana.deps, { guardianId: ana.id, completionId: enviada.id, autonomy: "com_lembrete" });
    expect(feita).toMatchObject({ status: "feita", autonomy: "com_lembrete", xp: 12, approvedBy: ana.id });
    expect((await alertaDe("aguardando", enviada.id))?.readAt).toBeInstanceOf(Date);
    expect(await getBalance(ana.deps, { childId: lia.id })).toEqual({ pieces: 4, reserved: 0, available: 4 });
    expect(await getSkillXp(lia.deps, { childId: lia.id })).toMatchObject({ estudos: 12 });

    const experiencia = await createReward(ana.deps, { guardianId: ana.id, title: "Cinema com pipoca", icon: "pipoca", cost: 3, familySeal: false });
    const pedido = await requestRedemption(lia.deps, { childId: lia.id, rewardId: experiencia.id });
    expect(await getBalance(lia.deps, { childId: lia.id })).toEqual({ pieces: 4, reserved: 3, available: 1 });
    expect((await alertaDe("troca", pedido.id))?.readAt).toBeUndefined();
    await decideRedemption(ana.deps, { guardianId: ana.id, redemptionId: pedido.id, approve: true, scheduledFor: addDays(hoje(), 1) });
    expect((await alertaDe("troca", pedido.id))?.readAt).toBeInstanceOf(Date);
    expect(await completeRedemption(ana.deps, { guardianId: ana.id, redemptionId: pedido.id })).toMatchObject({ status: "realizada" });

    const extrato = await getStatement(ana.deps, { childId: lia.id, from: addDays(hoje(), -1), to: addDays(hoje(), 1) });
    expect(extrato.map((l) => [l.kind, l.amount, l.balanceAfter, l.by])).toEqual([["tarefa", 4, 4, ana.id], ["troca", -3, 1, ana.id]]);

    const historico = await ana.deps.history.list(ana.familyId);
    expect(historico.map((h) => h.action)).toEqual(expect.arrayContaining(["criar", "terminar", "aprovar", "pedir_troca", "combinar_troca", "realizar_troca"]));
    expect(historico.find((h) => h.action === "terminar")).toMatchObject({ actorChildId: lia.id });
    expect(historico.find((h) => h.action === "aprovar")).toMatchObject({ guardianId: ana.id });
  });

  it("outro login lê o mesmo estado: nada ficou só na memória do cliente", async () => {
    const db = cliente();
    const { error } = await db.auth.signInWithPassword({ email: ana.email, password: SENHA });
    expect(error).toBeNull();
    const deps = createSupabaseDeps(db);
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 1, reserved: 0, available: 1 });
    expect((await deps.redemptions.listByChild(lia.id)).map((r) => r.status)).toEqual(["realizada"]);
  });

  it("S3-07 · as preferências gravadas chegam à criança, e as do responsável ficam com ele", async () => {
    await updatePreferences(ana.deps, { guardianId: ana.id, childId: lia.id, changes: { fontScale: 3, contrast: "alto", lowStimulus: true } });
    const prefs = (await getMyDay(lia.deps, { childId: lia.id })).child.preferences;
    expect(prefs).toMatchObject({ fontScale: 3, contrast: "alto", lowStimulus: true });
    expect(soundsEnabled(prefs)).toBe(false);
    await updateGuardianPreferences(ana.deps, { guardianId: ana.id, changes: { theme: "escuro" } });
    expect((await ana.deps.guardians.findById(ana.id))?.preferences).toMatchObject({ theme: "escuro", fontScale: 1 });
  });

  it("C16 · a ocorrência grava a data do fuso da família, mesmo quando em UTC já é outro dia", async () => {
    const agora = new Date();
    const fuso = ["Pacific/Kiritimati", "Etc/GMT+12"].find((tz) => toIsoDate(agora, tz) !== toIsoDate(agora, "UTC"))!;
    const dani = await novaFamilia("Dani");
    const { error } = await dani.db.from("families").update({ timezone: fuso }).eq("id", dani.familyId);
    expect(error).toBeNull();
    const caca = await novaCrianca(dani, "Caca");
    const tarefa = await novaTarefa(dani, caca.id);
    const enviada = await submitTask(caca.deps, { childId: caca.id, taskId: tarefa.id });
    expect(enviada.date).toBe(hoje(fuso));
    expect(enviada.date).not.toBe(toIsoDate(agora, "UTC"));
  });
});
