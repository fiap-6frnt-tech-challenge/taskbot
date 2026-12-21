import { addDays } from "@taskbot/domain";
import { diaDaSemana, DIAS_DA_SEMANA, MESES } from "@/shared/textos";

export const PERIODOS = [
  { valor: "7", rotulo: "Últimos 7 dias" },
  { valor: "30", rotulo: "Últimos 30 dias" },
  { valor: "tudo", rotulo: "Desde o início" },
] as const;
export type Periodo = (typeof PERIODOS)[number]["valor"];

/** Tipo de ação → tabelas do registro. */
export const TIPOS = {
  tarefas: { rotulo: "Tarefas e aprovações", tabelas: ["tasks", "occurrence_exceptions", "task_completions", "day_orders"] },
  trocas: { rotulo: "Trocas e recompensas", tabelas: ["redemptions", "rewards"] },
  agenda: { rotulo: "Agenda escolar", tabelas: ["school_events"] },
  familia: { rotulo: "Família e perfis", tabelas: ["children", "guardian_invites", "families"] },
} as const;
export type Tipo = keyof typeof TIPOS;

export interface Filtros {
  crianca?: string;
  /** "r:<id>" para um responsável, "c:<id>" para uma criança. */
  quem?: string;
  tipo?: Tipo;
  periodo: Periodo;
}

const um = (v: string | string[] | undefined) => (typeof v === "string" && v ? v : undefined);

export function lerFiltros(busca: Record<string, string | string[] | undefined>): Filtros {
  const tipo = um(busca.tipo);
  const periodo = um(busca.periodo);
  return {
    crianca: um(busca.crianca),
    quem: um(busca.quem),
    tipo: tipo && tipo in TIPOS ? (tipo as Tipo) : undefined,
    periodo: PERIODOS.some((p) => p.valor === periodo) ? (periodo as Periodo) : "7",
  };
}

export function enderecoDosFiltros(f: Filtros) {
  const busca = new URLSearchParams();
  if (f.crianca) busca.set("crianca", f.crianca);
  if (f.quem) busca.set("quem", f.quem);
  if (f.tipo) busca.set("tipo", f.tipo);
  if (f.periodo !== "7") busca.set("periodo", f.periodo);
  const texto = busca.toString();
  return texto ? `/familia/historico?${texto}` : "/familia/historico";
}

/** "Hoje · Qua, 25 nov", "Ontem · Ter, 24 nov" ou "Seg, 23 nov". */
export function rotuloDoDia(dia: string, hoje: string) {
  const data = `${DIAS_DA_SEMANA[diaDaSemana(dia)]}, ${Number(dia.slice(8, 10))} ${MESES[Number(dia.slice(5, 7)) - 1]!.slice(0, 3)}`;
  if (dia === hoje) return `Hoje · ${data}`;
  if (dia === addDays(hoje, -1)) return `Ontem · ${data}`;
  return data;
}
