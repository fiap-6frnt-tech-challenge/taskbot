import { describe, expect, it } from "vitest";
import { createTask, DomainError, type Task } from "@taskbot/domain";
import { createInMemoryDeps, familiaSouza, lia, responsaveis, tarefasDemo } from "@taskbot/domain/testing";
import { detalheDaTarefa, ERROS_DOS_CAMPOS, lerTarefa, resumoDaRecorrencia } from "../src/modules/tarefas/formulario";
import { horaCurta } from "../src/shared/textos";

function formulario(campos: Record<string, string | string[]>) {
  const form = new FormData();
  for (const [campo, valor] of Object.entries(campos)) for (const v of [valor].flat()) form.append(campo, v);
  return form;
}

const preenchido = {
  titulo: " Lição de matemática ",
  icone: "lapis",
  crianca: lia.id,
  habilidade: "estudos",
  periodo: "tarde",
  horario: "15:00",
  minutos: "20",
  pecas: "5",
  repeticao: "semanal",
  dias: ["1", "2", "3", "4", "5"],
  confirmacao: "responsavel",
  etapas: "Pegar caderno e lápis\n\n  Fazer as contas  \n",
  ordemLivre: "sim",
};

describe("S2-07: formulário de tarefas", () => {
  it("lê o formulário do Figma nos campos do domínio", () => {
    expect(lerTarefa(formulario(preenchido), familiaSouza.id)).toEqual({
      familyId: familiaSouza.id, childId: lia.id, title: "Lição de matemática", icon: "lapis", skill: "estudos",
      period: "tarde", time: "15:00", durationMinutes: 20, pieces: 5,
      recurrence: { kind: "semanal", weekdays: [1, 2, 3, 4, 5] }, confirmation: "responsavel", freeOrder: true,
      steps: [{ title: "Pegar caderno e lápis" }, { title: "Fazer as contas" }],
    });
  });

  it("Eu escolho troca as etapas por 3 opções, e uma vez grava a data", () => {
    const opcoes = { opcao0Titulo: "Ler", opcao0Icone: "livro", opcao0Dica: "15 min · na mesa da sala", opcao1Titulo: "Desenhar", opcao1Icone: "paleta", opcao2Titulo: "Correr", opcao2Icone: "correr" };
    const lido = lerTarefa(formulario({ ...preenchido, euEscolho: "sim", ...opcoes, repeticao: "uma_vez", data: "2026-12-12" }), familiaSouza.id);
    expect(lido.steps).toEqual([]);
    expect(lido.choices).toEqual([{ title: "Ler", icon: "livro", hint: "15 min · na mesa da sala" }, { title: "Desenhar", icon: "paleta" }, { title: "Correr", icon: "correr" }]);
    expect(lido.recurrence).toEqual({ kind: "uma_vez", date: "2026-12-12" });
  });

  it("mantém a duração das etapas que continuam com o mesmo título", () => {
    const dentes = tarefasDemo.find((t) => t.id === "tarefa-dentes")!;
    const lido = lerTarefa(formulario({ ...preenchido, etapas: "Pasta na escova\nEscovar\nGuardar a escova" }), familiaSouza.id, dentes);
    expect(lido.steps).toEqual([{ title: "Pasta na escova" }, { title: "Escovar", durationSeconds: 120 }, { title: "Guardar a escova" }]);
  });

  it("o erro do domínio volta para o campo do formulário", async () => {
    const deps = createInMemoryDeps({ families: [familiaSouza], children: [lia], guardians: responsaveis, now: new Date("2026-12-07T12:00:00Z") });
    const criar = (campos: Record<string, string | string[]>) =>
      createTask(deps, { guardianId: "resp-ana", task: lerTarefa(formulario({ ...preenchido, ...campos }), familiaSouza.id) });
    const campoDoErro = (e: unknown) => (e instanceof DomainError ? ERROS_DOS_CAMPOS[e.message]?.campo : undefined);

    await expect(criar({})).resolves.toMatchObject({ title: "Lição de matemática", updatedBy: "resp-ana" });
    expect(await criar({ horario: "09:00" }).catch(campoDoErro)).toBe("horario");
    expect(await criar({ pecas: "" }).catch(campoDoErro)).toBe("pecas");
    expect(await criar({ dias: [] }).catch(campoDoErro)).toBe("recorrencia");
    expect(await criar({ euEscolho: "sim" }).catch(campoDoErro)).toBe("opcoes");
  });

  it("resume a recorrência e os detalhes como na lista do Figma", () => {
    expect(resumoDaRecorrencia({ kind: "diaria" })).toBe("Todo dia");
    expect(resumoDaRecorrencia({ kind: "semanal", weekdays: [5, 1, 3, 2, 4] })).toBe("Seg a Sex");
    expect(resumoDaRecorrencia({ kind: "semanal", weekdays: [2, 4] })).toBe("Ter, Qui");
    expect(resumoDaRecorrencia({ kind: "semanal", weekdays: [0, 5, 6] })).toBe("Sex a Dom");
    expect(resumoDaRecorrencia({ kind: "uma_vez", date: "2026-12-12" })).toBe("Única · 12/12");
    const [mochila, , noite] = tarefasDemo as [Task, Task, Task];
    expect(detalheDaTarefa({ ...mochila, freeOrder: true })).toBe("Organização · 3 etapas · ordem livre · responsável confirma");
    expect(detalheDaTarefa(noite)).toBe("Ajudar em casa · escolha 1 de 3 · responsável confirma");
  });

  it("mostra a hora do conflito no fuso da família", () => {
    expect(horaCurta(new Date("2026-12-07T21:05:00Z"), "America/Sao_Paulo")).toBe("18h05");
  });
});
