"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { createChild, deleteChild, deleteFamily, DomainError, inviteGuardian, isValidPin, revokeInvite, setChildPin, updateChild } from "@taskbot/domain";
import { carregarExemplo, sair } from "@/infra/conta";
import { exigirResponsavel, type Deps } from "@/infra/container";
import { errosDoDominio, lerCrianca, lerInterface, type ErrosDaCrianca } from "@/shared/crianca/formulario";

export interface Resposta {
  erro?: string;
  erros?: ErrosDaCrianca;
  /** O nome escrito para confirmar a exclusão não confere. */
  confirmacao?: string;
  /** O cadastro valeu, mas falta um passo. */
  pendencia?: string;
}

const INDISPONIVEL = "Não conseguimos salvar agora. Tente de novo daqui a pouco.";

const NOME_NAO_CONFERE = "O nome não confere. Escreva como está entre aspas.";

const nomeNaoConfere = (e: unknown) => e instanceof DomainError && Boolean((e.details?.fields as Record<string, string> | undefined)?.confirmation);

async function executar(acao: (deps: Deps, guardianId: string) => Promise<Resposta | void>): Promise<Resposta> {
  const { deps, responsavel } = await exigirResponsavel("/familia");
  try {
    const resposta = (await acao(deps, responsavel.id)) ?? {};
    refresh();
    return resposta;
  } catch (e) {
    if (nomeNaoConfere(e)) return { confirmacao: NOME_NAO_CONFERE };
    if (e instanceof DomainError && e.code === "dados_invalidos") return { erros: errosDoDominio(e.details) };
    if (e instanceof DomainError && e.details?.motivo === "ja_e_responsavel") return { erro: "Essa pessoa já é responsável na família." };
    if (e instanceof DomainError && e.details?.motivo === "usado") {
      refresh();
      return { erro: "Esse convite já foi aceito." };
    }
    console.error(e);
    return { erro: INDISPONIVEL };
  }
}

export async function cadastrarCrianca(form: FormData): Promise<Resposta> {
  return executar(async (deps, guardianId) => {
    const { campos, pin } = lerCrianca(form);
    if (!isValidPin(pin)) throw new DomainError("dados_invalidos", "PIN inválido", { fields: { pin: true } });
    const crianca = await createChild(deps, { guardianId, ...campos });
    try {
      await setChildPin(deps, { guardianId, childId: crianca.id, pin });
    } catch (e) {
      console.error(e);
      return { pendencia: `${crianca.name} entrou na família, mas o PIN não foi gravado. Use “Trocar PIN” para criar.` };
    }
  });
}

export async function editarCrianca(childId: string, form: FormData): Promise<Resposta> {
  return executar(async (deps, guardianId) => {
    const { name, birthDate, robotName, robotColor, schoolYear } = lerCrianca(form).campos;
    await updateChild(deps, { guardianId, childId, changes: { name, birthDate, robotName, robotColor, schoolYear } });
  });
}

export async function mudarInterface(childId: string, valor: string): Promise<Resposta> {
  return executar(async (deps, guardianId) => {
    await updateChild(deps, { guardianId, childId, changes: { interfaceOverride: lerInterface(valor) } });
  });
}

export async function trocarPin(childId: string, pin: string): Promise<Resposta> {
  return executar((deps, guardianId) => setChildPin(deps, { guardianId, childId, pin }));
}

export async function excluirCrianca(childId: string, confirmacao: string): Promise<Resposta> {
  return executar((deps, guardianId) => deleteChild(deps, { guardianId, childId, confirmation: confirmacao }));
}

/** Apaga a família e as contas; quem excluiu sai e volta para a entrada. */
export async function excluirFamilia(confirmacao: string): Promise<Resposta> {
  const { demo, deps, responsavel } = await exigirResponsavel("/familia");
  if (demo) return { erro: "No modo demonstração, a família de exemplo não pode ser excluída." };
  try {
    await deleteFamily(deps, { guardianId: responsavel.id, confirmation: confirmacao });
  } catch (e) {
    if (nomeNaoConfere(e)) return { confirmacao: NOME_NAO_CONFERE };
    console.error(e);
    return { erro: INDISPONIVEL };
  }
  await sair();
  redirect("/entrar?excluida=1");
}

export async function restaurarExemplo(): Promise<Resposta> {
  await exigirResponsavel("/familia");
  const r = await carregarExemplo();
  if (!r.ok) return { erro: INDISPONIVEL };
  refresh();
  return {};
}

export async function convidarResponsavel(email: string): Promise<Resposta> {
  return executar(async (deps, guardianId) => {
    await inviteGuardian(deps, { guardianId, email });
  });
}

export async function cancelarConvite(inviteId: string): Promise<Resposta> {
  return executar(async (deps, guardianId) => {
    await revokeInvite(deps, { guardianId, inviteId });
  });
}
