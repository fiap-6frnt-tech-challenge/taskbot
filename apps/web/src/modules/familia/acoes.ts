"use server";

import { refresh } from "next/cache";
import { createChild, DomainError, inviteGuardian, isValidPin, revokeInvite, setChildPin, updateChild } from "@taskbot/domain";
import { exigirResponsavel, type Deps } from "@/infra/container";
import { errosDoDominio, lerCrianca, lerInterface, type ErrosDaCrianca } from "@/shared/crianca/formulario";

export interface Resposta {
  erro?: string;
  erros?: ErrosDaCrianca;
  /** O cadastro valeu, mas falta um passo. */
  pendencia?: string;
}

const INDISPONIVEL = "Não conseguimos salvar agora. Tente de novo daqui a pouco.";

async function executar(acao: (deps: Deps, guardianId: string) => Promise<Resposta | void>): Promise<Resposta> {
  const { deps, responsavel } = await exigirResponsavel("/familia");
  try {
    const resposta = (await acao(deps, responsavel.id)) ?? {};
    refresh();
    return resposta;
  } catch (e) {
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
