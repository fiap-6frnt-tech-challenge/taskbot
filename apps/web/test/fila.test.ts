import { describe, expect, it } from "vitest";
import { approveCompletion, getConfirmationQueue, type Task, type TaskOccurrence } from "@taskbot/domain";
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo, theo } from "@taskbot/domain/testing";
import { mensagemDaFalha, mensagemDoLote } from "../src/modules/fila/mensagens";
import { visaoDaFila } from "../src/modules/fila/textos";

const [ana] = responsaveis as [(typeof responsaveis)[0]];
const [mochila] = tarefasDemo as [Task];
const louca: Task = { ...mochila, id: "tarefa-louca", seriesId: "tarefa-louca", childId: theo.id, title: "Lavar a louça", icon: "louca", skill: "casa", pieces: 4 };
const FUSO = familiaSouza.timezone;
const as = (dia: string, hora: string) => new Date(`${dia}T${hora}:00-03:00`);

const enviada = (task: Task, date: string, submittedAt: Date, extra: Partial<TaskOccurrence> = {}): TaskOccurrence => ({
  id: `${task.id}:${date}`, taskId: task.id, childId: task.childId, date, status: "aguardando", helpRequested: false, stepIndex: 0, elapsedSeconds: 0,
  xp: 0, approvalSeq: 0, title: task.title, skill: task.skill, pieces: task.pieces, submittedAt, ...extra,
});

const familia = () =>
  createInMemoryDeps({
    families: [familiaSouza],
    children: [lia, theo],
    guardians: responsaveis,
    tasksV2: [mochila, louca],
    occurrences: [
      enviada(mochila, "2026-12-03", as("2026-12-03", "07:31"), { helpRequested: true }),
      enviada(louca, "2026-12-02", as("2026-12-02", "20:10")),
      enviada(louca, "2026-11-30", as("2026-11-30", "20:10")),
    ],
    now: as("2026-12-03", "18:00"),
  });

describe("S2-06: fila de confirmação na web", () => {
  it("monta as linhas do Figma, com a autonomia marcada e o Revisar juntos só nas de hoje", async () => {
    const visao = visaoDaFila(await getConfirmationQueue(familia(), { familyId: familiaSouza.id }), as("2026-12-03", "18:00"));
    expect(visao.aguardando.map((i) => [i.titulo, i.crianca, i.detalhe, i.autonomia, i.pediuAjuda, i.podeRevisar])).toEqual([
      ["Lavar a louça", "Theo", "Enviada em 30/11 · 4 peças · Ajudar em casa (Coração do peito)", "sozinho", false, false],
      ["Lavar a louça", "Theo", "Enviada ontem às 20:10 · 4 peças · Ajudar em casa (Coração do peito)", "sozinho", false, false],
      ["Arrumar a mochila", "Lia", "Enviada às 07:31 · 3 peças · Organização (Hélice)", "com_ajuda", true, true],
    ]);
    expect(visao.proximoPrazo).toBeUndefined();
  });

  it("Aprovadas hoje diz quem, quando e como; o Desfazer some com 10 minutos", async () => {
    const deps = familia();
    await approveCompletion(deps, { guardianId: ana.id, completionId: `${mochila.id}:2026-12-03`, autonomy: "com_lembrete" });
    const fila = await getConfirmationQueue(deps, { familyId: familiaSouza.id });

    const antes = visaoDaFila(fila, as("2026-12-03", "18:09"));
    expect(antes.aprovadas).toMatchObject([{ titulo: "Arrumar a mochila", detalhe: "Aprovada por Ana às 18h00 · Com lembrete", desfazerAte: "18h10" }]);
    expect(antes.proximoPrazo).toBe(60_000);

    const depois = visaoDaFila(fila, as("2026-12-03", "18:10"));
    expect(depois.aprovadas[0]).not.toHaveProperty("desfazerAte");
    expect(depois.proximoPrazo).toBeUndefined();
  });

  it("diz quem decidiu antes e quando, no fuso da família", () => {
    const conflito = (estado: string) => ({ codigo: "status_invalido" as const, detalhes: { por: "Ana", em: "2026-12-03T22:40:00+00:00", estado } });
    expect(mensagemDaFalha(conflito("feita"), "Arrumar a mochila", FUSO)).toEqual({ tipo: "informacao", texto: "Arrumar a mochila: já aprovada por Ana às 19h40." });
    expect(mensagemDaFalha(conflito("em_revisao"), "Arrumar a mochila", FUSO).texto).toBe("Arrumar a mochila: Ana pediu para revisar juntos às 19h40.");
    expect(mensagemDaFalha(conflito("aguardando"), "Arrumar a mochila", FUSO).texto).toBe("Arrumar a mochila: Ana desfez a aprovação às 19h40.");
  });

  it("explica as recusas do Desfazer e do Revisar juntos, e trata o resto como indisponível", () => {
    const recusa = (motivo: string) => mensagemDaFalha({ codigo: "acao_nao_permitida", detalhes: { motivo } }, "Arrumar a mochila", FUSO);
    expect(recusa("prazo").texto).toContain("o prazo de 10 minutos");
    expect(recusa("pecas_reservadas").texto).toContain("reservadas num pedido");
    expect(recusa("outro").tipo).toBe("erro");
    expect(mensagemDaFalha({ codigo: "indisponivel" }, "Arrumar a mochila", FUSO).tipo).toBe("erro");
  });

  it("no lote, conta as aprovadas e diz o que outro responsável já tinha decidido", () => {
    const decidida = { id: "a", detalhes: { por: "Caio", em: "2026-12-03T21:02:00+00:00", estado: "feita" } };
    const titulo = () => "Lavar a louça";
    expect(mensagemDoLote({ aprovadas: 2, decididas: [] }, titulo, FUSO)).toEqual({ tipo: "sucesso", texto: "2 tarefas aprovadas." });
    expect(mensagemDoLote({ aprovadas: 1, decididas: [decidida] }, titulo, FUSO).texto).toBe("1 tarefa aprovada. Lavar a louça: já aprovada por Caio às 18h02.");
    expect(mensagemDoLote({ aprovadas: 0, decididas: [decidida, decidida] }, titulo, FUSO).texto).toBe(
      "Nenhuma tarefa aprovada agora. 2 já tinham sido decididas por outro responsável.",
    );
  });
});
