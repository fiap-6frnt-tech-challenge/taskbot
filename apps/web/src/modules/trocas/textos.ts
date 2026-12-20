import { addDays, conflictFrom, toIsoDate, type RedemptionStatus } from "@taskbot/domain";
import type { TomDoSelo } from "@taskbot/ui";
import { DIAS_DA_SEMANA, diaDaSemana, horaCurta } from "@/shared/textos";

export type Periodo = "semana" | "passada" | "30dias";
export const PERIODOS: Record<Periodo, string> = { semana: "Esta semana", passada: "Semana passada", "30dias": "Últimos 30 dias" };
export const ehPeriodo = (v: unknown): v is Periodo => typeof v === "string" && v in PERIODOS;

export const SELO_DO_PEDIDO: Record<RedemptionStatus, { texto: string; tom: TomDoSelo }> = {
  aguardando: { texto: "Aguardando", tom: "aguardando" },
  combinada: { texto: "Combinado", tom: "marca" },
  realizada: { texto: "Realizado", tom: "feito" },
  recusada: { texto: "Agora não", tom: "neutro" },
  cancelada: { texto: "Cancelado", tom: "neutro" },
};

const hora = (quando: Date, fuso: string) => new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: fuso }).format(quando);

/** "Hoje, 17:42", "Ontem, 19:20", "Seg, 15:30" ou "28/11, 15:30". */
export function quandoCurto(quando: Date, fuso: string, hoje: string) {
  const dia = toIsoDate(quando, fuso);
  if (dia === hoje) return `Hoje, ${hora(quando, fuso)}`;
  if (dia === addDays(hoje, -1)) return `Ontem, ${hora(quando, fuso)}`;
  if (dia > addDays(hoje, -7)) return `${DIAS_DA_SEMANA[diaDaSemana(dia)]}, ${hora(quando, fuso)}`;
  return `${dia.slice(8)}/${dia.slice(5, 7)}, ${hora(quando, fuso)}`;
}

/** Dia (AAAA-MM-DD) como no Figma: "hoje", "amanhã", "sáb, 28". */
export function diaCurto(dia: string, hoje: string) {
  if (dia === hoje) return "hoje";
  if (dia === addDays(hoje, 1)) return "amanhã";
  if (dia === addDays(hoje, -1)) return "ontem";
  return `${DIAS_DA_SEMANA[diaDaSemana(dia)]!.toLowerCase()}, ${Number(dia.slice(8))}`;
}

/** "Passeio no parque: já aprovada por Ana às 18h02." O modo demonstração não diz quem: o texto fica genérico. */
export function textoDoConflito(titulo: string, detalhes: Record<string, unknown> | undefined, fuso: string) {
  const conflito = conflictFrom(detalhes);
  if (!conflito) return `${titulo}: outro responsável decidiu antes. A tela foi atualizada.`;
  const { by, at, status } = conflito;
  const quando = horaCurta(at, fuso);
  if (status === "combinada") return `${titulo}: já aprovada por ${by} às ${quando}.`;
  if (status === "realizada") return `${titulo}: ${by} marcou como realizada às ${quando}.`;
  if (status === "recusada") return `${titulo}: ${by} escolheu “Agora não” às ${quando}.`;
  if (status === "cancelada") return `${titulo}: ${by} cancelou o pedido às ${quando}.`;
  return `${titulo}: ${by} mudou este pedido às ${quando}.`;
}
