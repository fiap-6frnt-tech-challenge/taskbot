import type { SchoolEventKind } from "@taskbot/domain";
import type { TomDoSelo } from "@taskbot/ui";

export const TOM_DO_TIPO: Record<SchoolEventKind, TomDoSelo> = { prova: "aguardando", entrega: "marca", evento: "feito" };

export type CampoDoCompromisso = "crianca" | "tipo" | "titulo" | "data" | "horario";
export type ErrosDoCompromisso = Partial<Record<CampoDoCompromisso, string>>;

const MENSAGENS: Record<string, [CampoDoCompromisso, string]> = {
  childId: ["crianca", "Escolha a criança."],
  kind: ["tipo", "Escolha o tipo."],
  title: ["titulo", "Dê um nome ao compromisso, com até 60 caracteres."],
  date: ["data", "Escolha hoje ou uma data futura."],
  time: ["horario", "Confira o horário."],
};

export const traduzirErros = (detalhes: Record<string, unknown> | undefined): ErrosDoCompromisso =>
  Object.fromEntries(Object.keys((detalhes?.fields ?? {}) as object).flatMap((campo) => (MENSAGENS[campo] ? [MENSAGENS[campo]] : [])));
