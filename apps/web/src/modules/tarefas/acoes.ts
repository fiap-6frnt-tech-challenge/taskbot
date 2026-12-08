"use server";

import { redirect } from "next/navigation";
import { archiveTask, createTask, DomainError, latestTaskVersion, updateTask, type TaskFields } from "@taskbot/domain";
import { exigirResponsavel, type Deps } from "@/infra/container";
import { ERROS_DOS_CAMPOS, HORARIO_DO_PERIODO, horaCurta, lerTarefa, SEM_TAREFAS_V2, type EstadoDoEditor } from "./formulario";

const INDISPONIVEL = "Não conseguimos salvar agora. Tente de novo daqui a pouco.";
const SO_HOJE_FECHOU = "“Só hoje” não vale mais para esta tarefa: a de hoje já começou ou mudou. Recarregue a página e escolha de novo.";

type DepsV2 = Extract<Deps, { tasksV2: unknown }>;

/** Volta para a lista com os filtros que estavam abertos; só aceita /tarefas, para não virar redirecionamento aberto. */
function destino(form: FormData, aviso: "salva=1" | "salva=hoje" | "arquivada=1") {
  const voltar = form.get("voltar");
  const base = typeof voltar === "string" && /^\/tarefas(\?|$)/.test(voltar) ? voltar : "/tarefas";
  return `${base}${base.includes("?") ? "&" : "?"}${aviso}`;
}

function lerVersao(form: FormData) {
  const tarefa = form.get("tarefa");
  const serie = form.get("serie");
  return typeof tarefa === "string" && tarefa && typeof serie === "string"
    ? { taskId: tarefa, seriesId: serie, version: Number(form.get("versao")) }
    : null;
}

/** "Esta tarefa foi alterada por Caio às 18h05. Recarregar e aplicar de novo?" */
async function conflito(deps: DepsV2, guardianId: string, familyId: string, seriesId: string): Promise<EstadoDoEditor> {
  const atual = await latestTaskVersion(deps, { guardianId, seriesId });
  const [quem, familia] = await Promise.all([
    atual.updatedBy ? deps.guardians.findById(atual.updatedBy) : null,
    deps.families.findById(familyId),
  ]);
  const por = quem ? ` por ${quem.name}` : "";
  const hora = atual.updatedAt && familia ? ` às ${horaCurta(atual.updatedAt, familia.timezone)}` : "";
  if (atual.archivedAt) return { conflito: { mensagem: `Esta tarefa foi arquivada${por}${hora}.`, recarregar: "/tarefas" } };
  return {
    conflito: {
      mensagem: `Esta tarefa foi alterada${por}${hora}. Recarregar e aplicar de novo?`,
      recarregar: `/tarefas?editar=${encodeURIComponent(seriesId)}`,
    },
  };
}

/** Cada falha vira mensagem: a Server Action nunca deixa o erro chegar como 500. */
async function falha(e: unknown, deps: DepsV2, guardianId: string, familyId: string, seriesId?: string): Promise<EstadoDoEditor> {
  if (!(e instanceof DomainError)) {
    console.error(e);
    return { erro: INDISPONIVEL };
  }
  if (e.code === "dados_invalidos") {
    const campo = ERROS_DOS_CAMPOS[e.message];
    return campo ? { erros: { [campo.campo]: campo.mensagem } } : { erro: "Confira os campos." };
  }
  if (e.code === "conflito_de_versao" && seriesId) return conflito(deps, guardianId, familyId, seriesId);
  // "Criança não encontrada" ou "Criança de outra família" (validateChild)
  if (e.message.startsWith("Criança")) return { erros: { crianca: "Escolha uma criança da família." } };
  if (e.code === "acao_nao_permitida") return { erro: "Esta versão da tarefa já foi encerrada. Recarregue a página para ver a atual." };
  return { erro: INDISPONIVEL };
}

export async function salvarTarefa(_: EstadoDoEditor, form: FormData): Promise<EstadoDoEditor> {
  const { deps, responsavel } = await exigirResponsavel("/tarefas");
  if (!("tasksV2" in deps)) return { erro: SEM_TAREFAS_V2 };
  const guardianId = responsavel.id;
  const versao = lerVersao(form);
  const soHoje = versao !== null && form.get("escopo") === "so_hoje";
  let rascunho: TaskFields | undefined;
  try {
    const anterior = versao ? await latestTaskVersion(deps, { guardianId, seriesId: versao.seriesId }) : undefined;
    rascunho = lerTarefa(form, responsavel.familyId, anterior);
    if (versao) await updateTask(deps, { guardianId, taskId: versao.taskId, version: versao.version, applyTo: soHoje ? "so_hoje" : "daqui_para_frente", task: rascunho });
    else await createTask(deps, { guardianId, task: rascunho });
  } catch (e) {
    // A criança começou a de hoje enquanto o formulário estava aberto (o resto o formulário já impede)
    if (soHoje && e instanceof DomainError && e.code === "acao_nao_permitida") return { erro: SO_HOJE_FECHOU };
    const estado = await falha(e, deps, guardianId, responsavel.familyId, versao?.seriesId);
    if (estado.erros?.horario && rascunho) estado.erros.horario = HORARIO_DO_PERIODO[rascunho.period] ?? estado.erros.horario;
    return estado;
  }
  redirect(destino(form, soHoje ? "salva=hoje" : "salva=1"));
}

export async function arquivarTarefa(_: EstadoDoEditor, form: FormData): Promise<EstadoDoEditor> {
  const { deps, responsavel } = await exigirResponsavel("/tarefas");
  if (!("tasksV2" in deps)) return { erro: SEM_TAREFAS_V2 };
  const versao = lerVersao(form);
  if (!versao) return { erro: INDISPONIVEL };
  try {
    await archiveTask(deps, { guardianId: responsavel.id, taskId: versao.taskId, version: versao.version });
  } catch (e) {
    return falha(e, deps, responsavel.id, responsavel.familyId, versao.seriesId);
  }
  redirect(destino(form, "arquivada=1"));
}
