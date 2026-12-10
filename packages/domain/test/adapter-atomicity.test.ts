import { describe, expect, it } from "vitest";
import { approveCompletion, getBalance, requestRedemption, reviewTogether, submitTask } from "../src";
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo } from "../src/testing";

describe("adaptação em memória", () => {
  it("conclusões simultâneas não duplicam a ocorrência nem o crédito automático", async () => {
    const task = { ...tarefasDemo.find(t => t.id === "tarefa-dentes")!, steps: [] };
    const deps = createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: responsaveis,
      tasks: [task], now: new Date("2026-12-03T22:00:00Z") });
    const input = { childId: lia.id, taskId: task.id, date: "2026-12-03" };
    const result = await Promise.all([submitTask(deps, input), submitTask(deps, input)]);
    expect(result[0]?.id).toBe(result[1]?.id);
    expect(await deps.occurrences.listByChild(lia.id)).toHaveLength(1);
    expect((await getBalance(deps, { childId: lia.id })).pieces).toBe(task.pieces);
  });
  it("reserva apenas um dos pedidos concorrentes quando o saldo não cobre ambos", async () => {
    const deps = createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: responsaveis,
      ledger: [{ id: "credit", childId: lia.id, kind: "tarefa", amount: 10, refId: "old", seq: 1, createdAt: new Date() }],
      rewards: ["a", "b"].map(id => ({ id, familyId: lia.familyId, title: id, icon: "x", cost: 10, familySeal: false })) });
    const results = await Promise.allSettled(["a", "b"].map(rewardId => requestRedemption(deps, { childId: lia.id, rewardId })));
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter(r => r.status === "rejected")).toHaveLength(1);
    expect(await getBalance(deps, { childId: lia.id })).toEqual({ pieces: 10, reserved: 10, available: 0 });
  });

  it("aprovação e revisão concorrentes não sobrescrevem uma à outra", async () => {
    const task = { ...tarefasDemo.find(t => t.id === "tarefa-mochila")!, steps: [] };
    const deps = createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: responsaveis,
      tasks: [task], now: new Date("2026-12-03T22:00:00Z") });
    const sent = await submitTask(deps, { childId: lia.id, taskId: task.id, date: "2026-12-03" });
    const results = await Promise.allSettled([
      reviewTogether(deps, { guardianId: responsaveis[0]!.id, completionId: sent.id }),
      approveCompletion(deps, { guardianId: responsaveis[0]!.id, completionId: sent.id, autonomy: "sozinho" }),
    ]);
    expect(results.filter(r => r.status === "fulfilled")).toHaveLength(1);
    const current = await deps.occurrences.findById(sent.id);
    expect(["em_revisao", "feita"]).toContain(current?.status);
    expect((await getBalance(deps, { childId: lia.id })).pieces).toBe(current?.status === "feita" ? task.pieces : 0);
  });

  it("bloqueia o PIN após cinco erros e libera após 15 minutos", async () => {
    const now = new Date("2026-12-07T12:00:00Z");
    const deps = createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: responsaveis, now });
    await deps.childSession.setPin(responsaveis[0]!.id, lia.id, "1234");
    for (let n = 4; n >= 1; n--) expect(await deps.childSession.signIn(lia.id, "0000")).toEqual({ ok: false, remainingAttempts: n });
    await expect(deps.childSession.signIn(lia.id, "0000")).rejects.toMatchObject({ code: "pin_bloqueado" });
    await expect(deps.childSession.signIn(lia.id, "1234")).rejects.toMatchObject({ code: "pin_bloqueado" });
    deps.setNow(new Date(now.getTime() + 15 * 60 * 1000));
    expect(await deps.childSession.signIn(lia.id, "1234")).toMatchObject({ ok: true, childId: lia.id });
    expect(await deps.childSession.currentChildId()).toBe(lia.id);
    await deps.childSession.signOut();
    expect(await deps.childSession.currentChildId()).toBeNull();
  });

  it("exige o e-mail convidado e só aceita o convite uma vez", async () => {
    const deps = createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: responsaveis });
    const invite = await deps.invites.create(responsaveis[0]!.id, "Pessoa@exemplo.com");
    await expect(deps.invites.accept({ guardianId: "new", email: "outro@exemplo.com", name: "Pessoa", code: invite.code })).rejects.toMatchObject({ code: "convite_invalido" });
    expect(await deps.invites.accept({ guardianId: "new", email: "pessoa@exemplo.com", name: "Pessoa", code: invite.code.toLowerCase() })).toBe(familiaSouza.id);
    await expect(deps.invites.accept({ guardianId: "other", email: "pessoa@exemplo.com", name: "Pessoa", code: invite.code })).rejects.toMatchObject({ code: "convite_invalido" });
  });
});
