import { describe, expect, it } from "vitest";
import { archiveReward, cancelRedemption, completeRedemption, decideRedemption, getShop, requestRedemption } from "../src";
import { createInMemoryDeps, familiaSouza, lancamentosDemo, lia, recompensasDemo, responsaveis, theo } from "../src/testing";

const quinta = new Date(2026, 11, 3, 18, 0);

function setup() {
  return createInMemoryDeps({
    families: [familiaSouza],
    children: [lia, theo],
    guardians: responsaveis,
    rewards: recompensasDemo,
    ledger: lancamentosDemo,
    now: quinta,
  });
}

const faltando = async (d: ReturnType<typeof setup>, childId = lia.id) =>
  Object.fromEntries((await getShop(d, { childId })).items.map((i) => [i.reward.id, i.missing]));

describe("getShop (S3-04)", () => {
  it("lista as experiências ativas da mais barata à mais cara, com quanto falta no disponível", async () => {
    const loja = await getShop(setup(), { childId: lia.id });
    expect(loja.balance).toEqual({ pieces: 12, reserved: 0, available: 12 });
    expect(loja.today).toBe("2026-12-03");
    expect(loja.timezone).toBe(familiaSouza.timezone);
    expect(loja.items.map((i) => [i.reward.title, i.missing])).toEqual([
      ["Escolher o filme da sexta", 0],
      ["Cozinhar juntos", 23],
      ["Passeio no parque", 38],
    ]);
    expect(loja.orders).toEqual([]);
  });

  it("pedir reserva as peças na hora e marca a experiência com o pedido aguardando", async () => {
    const d = setup();
    const pedido = await requestRedemption(d, { childId: lia.id, rewardId: "rec-filme" });
    const loja = await getShop(d, { childId: lia.id });
    expect(loja.balance).toEqual({ pieces: 12, reserved: 10, available: 2 });
    expect(loja.items[0]).toMatchObject({ awaiting: pedido, missing: 0 });
    expect(await faltando(d)).toEqual({ "rec-filme": 0, "rec-cozinhar": 33, "rec-parque": 48 });
    expect(loja.orders).toEqual([{ redemption: pedido, reward: recompensasDemo[0] }]);
  });

  it("toque duplo em Pedir cria um pedido só", async () => {
    const d = setup();
    const [a, b] = await Promise.all([
      requestRedemption(d, { childId: lia.id, rewardId: "rec-filme" }),
      requestRedemption(d, { childId: lia.id, rewardId: "rec-filme" }),
    ]);
    expect(a.id).toBe(b.id);
    expect((await getShop(d, { childId: lia.id })).orders).toHaveLength(1);
  });

  it("sem saldo disponível, o pedido não é criado e nada é debitado", async () => {
    const d = setup();
    await expect(requestRedemption(d, { childId: lia.id, rewardId: "rec-cozinhar" })).rejects.toMatchObject({ code: "saldo_insuficiente" });
    const loja = await getShop(d, { childId: lia.id });
    expect(loja.balance).toEqual({ pieces: 12, reserved: 0, available: 12 });
    expect(loja.orders).toEqual([]);
    expect(await d.ledger.listByChild(lia.id)).toHaveLength(lancamentosDemo.filter((l) => l.childId === lia.id).length);
  });

  it("cancelar ou ter o pedido recusado devolve as peças ao disponível, sem lançamento de estorno", async () => {
    const d = setup();
    const cancelado = await requestRedemption(d, { childId: theo.id, rewardId: "rec-filme" });
    const semSaldo = await requestRedemption(d, { childId: theo.id, rewardId: "rec-parque" }).catch((e: unknown) => e);
    expect(semSaldo).toMatchObject({ code: "saldo_insuficiente" });
    expect((await getShop(d, { childId: theo.id })).balance.available).toBe(20);

    await cancelRedemption(d, { childId: theo.id, redemptionId: cancelado.id });
    const pedido = await requestRedemption(d, { childId: theo.id, rewardId: "rec-filme" });
    await decideRedemption(d, { guardianId: "resp-ana", redemptionId: pedido.id, approve: false });

    const loja = await getShop(d, { childId: theo.id });
    expect(loja.balance).toEqual({ pieces: 30, reserved: 0, available: 30 });
    expect((await d.ledger.listByChild(theo.id)).filter((l) => l.kind !== "tarefa")).toEqual([]);
    expect(loja.items.every((i) => !i.awaiting)).toBe(true);
  });

  it("Meus pedidos: aguardando e combinados primeiro, depois os encerrados do mais recente ao mais antigo", async () => {
    const d = setup();
    const pedir = async (rewardId: string, minuto: number) => {
      d.setNow(new Date(2026, 11, 3, 18, minuto));
      return requestRedemption(d, { childId: theo.id, rewardId });
    };
    const realizado = await pedir("rec-filme", 1);
    await decideRedemption(d, { guardianId: "resp-ana", redemptionId: realizado.id, approve: true });
    await completeRedemption(d, { guardianId: "resp-ana", redemptionId: realizado.id });
    const recusado = await pedir("rec-filme", 2);
    await decideRedemption(d, { guardianId: "resp-caio", redemptionId: recusado.id, approve: false });
    const combinado = await pedir("rec-filme", 3);
    await decideRedemption(d, { guardianId: "resp-caio", redemptionId: combinado.id, approve: true, scheduledFor: "2026-12-05" });
    const aguardando = await pedir("rec-filme", 4);

    const loja = await getShop(d, { childId: theo.id });
    expect(loja.orders.map((o) => [o.redemption.id, o.redemption.status])).toEqual([
      [aguardando.id, "aguardando"],
      [combinado.id, "combinada"],
      [recusado.id, "recusada"],
      [realizado.id, "realizada"],
    ]);
    expect(loja.orders[1]!.redemption.scheduledFor).toBe("2026-12-05");
  });

  it("a experiência arquivada sai da loja, e o pedido dela continua em Meus pedidos", async () => {
    const d = setup();
    const pedido = await requestRedemption(d, { childId: lia.id, rewardId: "rec-filme" });
    await archiveReward(d, { guardianId: "resp-ana", rewardId: "rec-filme" });
    const loja = await getShop(d, { childId: lia.id });
    expect(loja.items.map((i) => i.reward.id)).toEqual(["rec-cozinhar", "rec-parque"]);
    expect(loja.orders.map((o) => o.redemption.id)).toEqual([pedido.id]);
    expect(loja.balance.available).toBe(2);
  });

  it("criança inexistente: nao_encontrado", async () => {
    await expect(getShop(setup(), { childId: "crianca-que-nao-existe" })).rejects.toMatchObject({ code: "nao_encontrado" });
  });
});
