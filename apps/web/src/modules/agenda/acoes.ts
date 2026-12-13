"use server";

import { refresh } from "next/cache";
import { createSchoolEvent, deleteSchoolEvent, DomainError, updateSchoolEvent, type SchoolEventFields, type SchoolEventKind } from "@taskbot/domain";
import { exigirResponsavel, type Deps } from "@/infra/container";
import { traduzirErros, type ErrosDoCompromisso } from "./textos";

export interface Resposta {
  erro?: string;
  erros?: ErrosDoCompromisso;
}

async function executar(acao: (deps: Deps, guardianId: string) => Promise<unknown>): Promise<Resposta> {
  const { deps, responsavel } = await exigirResponsavel("/agenda");
  try {
    await acao(deps, responsavel.id);
    refresh();
    return {};
  } catch (e) {
    if (e instanceof DomainError && e.code === "dados_invalidos") return { erros: traduzirErros(e.details) };
    if (e instanceof DomainError && e.code === "nao_encontrado") {
      refresh();
      return { erro: "Outro responsável já tirou esse compromisso da agenda." };
    }
    console.error(e);
    return { erro: "Não conseguimos salvar agora. Tente de novo daqui a pouco." };
  }
}

function ler(form: FormData): SchoolEventFields {
  const texto = (campo: string) => String(form.get(campo) ?? "").trim();
  return { childId: texto("crianca"), kind: texto("tipo") as SchoolEventKind, title: texto("titulo"), date: texto("data"), time: texto("horario") || undefined };
}

export async function salvarCompromisso(eventId: string | undefined, form: FormData): Promise<Resposta> {
  return executar((deps, guardianId) =>
    eventId ? updateSchoolEvent(deps, { guardianId, eventId, changes: ler(form) }) : createSchoolEvent(deps, { guardianId, ...ler(form) }),
  );
}

export async function apagarCompromisso(eventId: string): Promise<Resposta> {
  return executar((deps, guardianId) => deleteSchoolEvent(deps, { guardianId, eventId }));
}
