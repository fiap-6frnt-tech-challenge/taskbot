import { describe, expect, it } from "vitest";
import type { ActivityEntry, DailySummary } from "@taskbot/domain";
import { horaDoResumo, linhasDoResumo, textoDoAlerta } from "../src/modules/alertas/textos";
import { antesEDepois } from "../src/modules/historico/atividade";
import { enderecoDosFiltros, lerFiltros, rotuloDoDia } from "../src/modules/historico/textos";

const edicao = (antes: Record<string, unknown>, depois: Record<string, unknown>): ActivityEntry => ({
  id: "1", familyId: "f", action: "editar", entity: "tasks", data: { antes, depois }, createdAt: new Date(),
});

describe("histórico", () => {
  it("rotula o dia como no Figma", () => {
    expect(rotuloDoDia("2026-12-21", "2026-12-21")).toBe("Hoje · Seg, 21 dez");
    expect(rotuloDoDia("2026-12-20", "2026-12-21")).toBe("Ontem · Dom, 20 dez");
    expect(rotuloDoDia("2026-11-03", "2026-12-21")).toBe("Ter, 3 nov");
  });

  it("lê só filtros conhecidos e volta ao mesmo endereço", () => {
    expect(lerFiltros({ tipo: "inventado", periodo: "99", crianca: ["a", "b"] })).toEqual({ crianca: undefined, quem: undefined, tipo: undefined, periodo: "7" });
    const filtros = lerFiltros({ crianca: "lia", quem: "r:ana", tipo: "trocas", periodo: "30" });
    expect(enderecoDosFiltros(filtros)).toBe("/familia/historico?crianca=lia&quem=r%3Aana&tipo=trocas&periodo=30");
    expect(enderecoDosFiltros(lerFiltros({}))).toBe("/familia/historico");
  });

  it("mostra o antes e o depois dos campos conhecidos, no máximo dois", () => {
    expect(antesEDepois(edicao({ duration_minutes: 20 }, { duration_minutes: 25 }))).toBe("20 min → 25 min");
    expect(antesEDepois(edicao({ time: "07:00:00", pieces: 1, title: "A" }, { time: null, pieces: 2, title: "B" }))).toBe("07:00 → sem horário · 1 peça → 2 peças");
    expect(antesEDepois(edicao({ steps: [] }, { steps: [1] }))).toBeUndefined();
  });
});

describe("alertas", () => {
  it("o alerta visto fica no passado: a pendência pode já ter acabado", () => {
    const alerta = { id: "a", familyId: "f", childId: "lia", kind: "aguardando" as const, refId: "o", data: { titulo: "Regar as plantas" }, createdAt: new Date() };
    const nomes = new Map([["lia", "Lia"]]);
    expect(textoDoAlerta(alerta, nomes)).toMatchObject({ titulo: "Regar as plantas aguarda confirmação", detalhe: "Lia" });
    expect(textoDoAlerta({ ...alerta, readAt: new Date() }, nomes)).toMatchObject({ titulo: 'Lia enviou "Regar as plantas" para confirmação', detalhe: undefined });
    const troca = { ...alerta, kind: "troca" as const, data: { titulo: "Parque", custo: 50 } };
    expect(textoDoAlerta(troca, nomes).detalhe).toBe("50 peças · aguardando você");
    expect(textoDoAlerta({ ...troca, readAt: new Date() }, nomes).detalhe).toBe("50 peças");
  });

  it("escreve o horário do resumo", () => {
    expect(horaDoResumo("18:00")).toBe("18h");
    expect(horaDoResumo("07:30")).toBe("7h30");
  });

  it("o resumo de ontem fala de ontem e de hoje", () => {
    const resumo: DailySummary = { date: "2026-12-20", completed: 1, awaiting: 2, help: 0, redemptions: 1, tomorrowEvents: [{ title: "Prova", childId: "lia", time: "08:00:00" } as DailySummary["tomorrowEvents"][0]] };
    expect(linhasDoResumo(resumo, new Map([["lia", "Lia"]]), "ontem")).toEqual([
      "1 tarefa feita ontem.",
      "2 tarefas aguardam confirmação e 1 pedido de troca aguarda você.",
      "Hoje: Prova de Lia (08:00).",
    ]);
  });
});
