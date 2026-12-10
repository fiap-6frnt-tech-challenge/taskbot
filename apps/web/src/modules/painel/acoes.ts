"use server";

import { redirect } from "next/navigation";
import { approveCompletion, cancelOccurrence, DomainError, postponeOccurrence, restoreOccurrence } from "@taskbot/domain";
import { exigirResponsavel, type Deps } from "@/infra/container";
import type { AvisoDoPainel } from "./avisos";

type DepsV2 = Extract<Deps, { tasksV2: unknown }>;

const texto = (form: FormData, campo: string) => {
  const valor = form.get(campo);
  return typeof valor === "string" ? valor : "";
};

function voltar(form: FormData, aviso: AvisoDoPainel): never {
  const busca = new URLSearchParams({ aviso });
  const crianca = texto(form, "crianca");
  if (crianca) busca.set("crianca", crianca);
  redirect(`/painel?${busca}`);
}

// status_invalido: a criança enviou, ou outro responsável decidiu, com a tela aberta; o painel recarregado mostra a linha atual
async function executar(form: FormData, sucesso: AvisoDoPainel, acao: (deps: DepsV2, guardianId: string) => Promise<unknown>): Promise<never> {
  const { deps, responsavel } = await exigirResponsavel("/painel");
  if (!("tasksV2" in deps)) voltar(form, "indisponivel");
  try {
    await acao(deps, responsavel.id);
  } catch (e) {
    if (e instanceof DomainError && (e.code === "status_invalido" || e.code === "conflito_de_versao")) voltar(form, "mudou");
    if (e instanceof DomainError && e.code === "acao_nao_permitida") voltar(form, "nao_permitida");
    console.error(e);
    voltar(form, "erro");
  }
  voltar(form, sucesso);
}

/** "Com ajuda" se a criança pediu ajuda, "Fez sozinho" nos outros casos; o responsável corrige depois, se quiser. */
export async function confirmarTarefa(form: FormData) {
  await executar(form, "confirmada", (deps, guardianId) =>
    approveCompletion(deps, {
      guardianId,
      completionId: texto(form, "ocorrencia"),
      autonomy: texto(form, "ajuda") === "sim" ? "com_ajuda" : "sozinho",
    }),
  );
}

export async function adiarTarefa(form: FormData) {
  await executar(form, "adiada", (deps, guardianId) =>
    postponeOccurrence(deps, { guardianId, taskId: texto(form, "tarefa"), date: texto(form, "data"), postponedTo: texto(form, "para") }),
  );
}

export async function hojeNao(form: FormData) {
  await executar(form, "hoje_nao", (deps, guardianId) => cancelOccurrence(deps, { guardianId, taskId: texto(form, "tarefa"), date: texto(form, "data") }));
}

export async function desfazerExcecao(form: FormData) {
  await executar(form, "desfeita", (deps, guardianId) => restoreOccurrence(deps, { guardianId, taskId: texto(form, "tarefa"), date: texto(form, "data") }));
}
