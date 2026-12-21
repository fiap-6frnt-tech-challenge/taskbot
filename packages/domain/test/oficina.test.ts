import { describe, expect, it } from "vitest";
import { approveCompletion, getCelebration, getWorkshop, markAchievementSeen, undoApproval, type Achievement, type LedgerEntry, type TaskOccurrence } from "../src";
import { createInMemoryDeps, familiaSouza, lancamentosDemo, lia, ocorrenciasDemo, recompensasDemo, responsaveis, tarefasDemo, theo } from "../src/testing";

const as = (hora: number, minuto: number, dia = 3) => new Date(2026, 11, dia, hora, minuto);
const quinta = as(18, 0);

const mochila: TaskOccurrence = {
  id: "tarefa-mochila:2026-12-03", taskId: "tarefa-mochila", childId: lia.id, date: "2026-12-03", status: "aguardando",
  helpRequested: false, stepIndex: 0, elapsedSeconds: 0, xp: 0, approvalSeq: 0, title: "Arrumar a mochila", skill: "organizacao", pieces: 3,
};

function setup(extra: { achievements?: Achievement[]; ledger?: LedgerEntry[]; now?: Date } = {}) {
  return createInMemoryDeps({
    families: [familiaSouza],
    children: [lia, theo],
    guardians: responsaveis,
    tasks: tarefasDemo,
    rewards: recompensasDemo,
    ledger: extra.ledger ?? lancamentosDemo,
    occurrences: [...ocorrenciasDemo, mochila],
    achievements: extra.achievements ?? [],
    now: extra.now ?? quinta,
  });
}

const conquista = (key: Achievement["key"], dia: number, seenAt?: Date): Achievement => ({ childId: lia.id, key, earnedAt: as(9, 0, dia), ...(seenAt ? { seenAt } : {}) });

describe("getWorkshop e getCelebration (S3-09)", () => {
  it("a aprovação dá a Patente Nº 001, que celebra uma vez e fica depois do Desfazer (G1, G4, G10)", async () => {
    const d = setup();
    await approveCompletion(d, { guardianId: "resp-ana", completionId: mochila.id, autonomy: "sozinho" });

    const oficina = await getWorkshop(d, { childId: lia.id });
    expect(oficina.achievements).toMatchObject([{ key: "nivel:organizacao:2", kind: "nivel", skill: "organizacao", level: 2, number: 1 }]);
    expect(oficina.robot.pieces.find((p) => p.skill === "organizacao")).toMatchObject({ xp: 115, level: 2 });
    expect((await getCelebration(d, { childId: lia.id })).achievements.map((a) => a.key)).toEqual(["nivel:organizacao:2"]);

    await markAchievementSeen(d, { childId: lia.id, keys: ["nivel:organizacao:2"] });
    expect((await getCelebration(d, { childId: lia.id })).achievements).toEqual([]);

    d.setNow(as(18, 7));
    await undoApproval(d, { guardianId: "resp-ana", completionId: mochila.id });
    const depois = await getWorkshop(d, { childId: lia.id });
    expect(depois.achievements.map((a) => a.key)).toEqual(["nivel:organizacao:2"]);
    expect(depois.robot.pieces.find((p) => p.skill === "organizacao")).toMatchObject({ xp: 90, level: 2 });
    expect((await getCelebration(d, { childId: lia.id })).achievements).toEqual([]);
  });

  it("numera só as patentes, pela ordem em que foram ganhas, e diz o selo de cada experiência", async () => {
    const d = setup({
      achievements: [
        conquista("selo:familia_em_equipe", 4),
        conquista("nivel:estudos:2", 2),
        conquista("rara:adesivo_estrela", 1),
        conquista("selo:rec-cozinhar", 3),
        conquista("nivel:organizacao:2", 1),
      ],
    });
    const oficina = await getWorkshop(d, { childId: lia.id });
    expect(oficina.achievements.map((a) => [a.key, a.kind === "nivel" ? a.number : undefined])).toEqual([
      ["nivel:organizacao:2", 1],
      ["rara:adesivo_estrela", undefined],
      ["nivel:estudos:2", 2],
      ["selo:rec-cozinhar", undefined],
      ["selo:familia_em_equipe", undefined],
    ]);
    expect(oficina.achievements.find((a) => a.key === "selo:rec-cozinhar")).toMatchObject({ kind: "selo", reward: { title: "Cozinhar juntos" } });
    expect(oficina.achievements.find((a) => a.key === "selo:familia_em_equipe")).not.toHaveProperty("reward");
    expect(oficina.pendingSeals).toEqual([]);
    expect((await getWorkshop(setup(), { childId: lia.id })).pendingSeals.map((r) => r.id)).toEqual(["rec-cozinhar"]);
  });

  it("o estágio geral é a média dos níveis das 4 peças, arredondada para baixo", async () => {
    const lia4323 = setup({
      achievements: (["nivel:organizacao:2", "nivel:organizacao:3", "nivel:organizacao:4", "nivel:autocuidado:2", "nivel:autocuidado:3", "nivel:estudos:2", "nivel:casa:2", "nivel:casa:3"] as const)
        .map((key, i) => conquista(key, 1 + i)),
    });
    const oficina = await getWorkshop(lia4323, { childId: lia.id });
    expect(oficina.robot.pieces.map((p) => [p.skill, p.level])).toEqual([["estudos", 2], ["organizacao", 4], ["autocuidado", 3], ["casa", 3]]);
    expect(oficina.stage).toBe(3);
    expect((await getWorkshop(setup(), { childId: theo.id })).stage).toBe(1);
  });

  it("o bônus de constância aparece na semana em que chegou e não aparece estornado", async () => {
    const bonus = (seq: number, dia: number): LedgerEntry => ({
      id: `bonus-${seq}`, childId: lia.id, kind: "bonus", amount: 5, refId: "crianca-lia:2026-11-30", seq, createdAt: as(19, 0, dia),
    });
    const estorno: LedgerEntry = { id: "estorno-bonus", childId: lia.id, kind: "estorno", amount: -5, refId: "crianca-lia:2026-11-30", seq: 1, createdBy: "resp-ana", createdAt: as(19, 5, 4) };
    const bonuses = async (ledger: LedgerEntry[], now = as(10, 0, 6)) => (await getCelebration(setup({ ledger, now }), { childId: lia.id })).bonuses.map((b) => b.id);

    expect(await bonuses([...lancamentosDemo, bonus(1, 4)])).toEqual(["bonus-1"]);
    expect(await bonuses([...lancamentosDemo, bonus(1, 4), estorno])).toEqual([]);
    expect(await bonuses([...lancamentosDemo, bonus(1, 4), estorno, bonus(2, 5)])).toEqual(["bonus-2"]);
    expect(await bonuses([...lancamentosDemo, bonus(1, 4)], as(10, 0, 12))).toEqual([]);
  });
});
