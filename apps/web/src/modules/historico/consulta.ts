import "server-only";
import { addDays, type FamilyId, type HistoryFilter, type RobotColor } from "@taskbot/domain";
import type { Deps } from "@/infra/container";
import { linhasDoHistorico, type LinhaDoHistorico } from "./atividade";
import { TIPOS, type Filtros } from "./textos";

const POR_PAGINA = 30;

export interface PaginaDoHistorico {
  linhas: LinhaDoHistorico[];
  /** Cursor da próxima página; sem ele, acabou. */
  mais?: string;
}

export interface Historico extends PaginaDoHistorico {
  hoje: string;
  criancas: { id: string; nome: string; cor: RobotColor }[];
  responsaveis: { id: string; nome: string }[];
}

/** Meia-noite do dia no fuso da família. */
function inicioDoDia(iso: string, fuso: string): Date {
  const meioDia = new Date(`${iso}T12:00:00Z`);
  const relogio = new Intl.DateTimeFormat("sv-SE", { timeZone: fuso, dateStyle: "short", timeStyle: "medium" }).format(meioDia);
  const diferenca = Date.parse(`${relogio.replace(" ", "T")}Z`) - meioDia.getTime();
  return new Date(Date.parse(`${iso}T00:00:00Z`) - diferenca);
}

function filtroDoRepositorio(f: Filtros, hoje: string, fuso: string, antes?: string): HistoryFilter {
  const [tipoDeQuem, idDeQuem] = f.quem?.split(":") ?? [];
  return {
    limit: POR_PAGINA + 1,
    ...(f.crianca ? { childId: f.crianca } : {}),
    ...(idDeQuem ? { actor: tipoDeQuem === "c" ? { childId: idDeQuem } : { guardianId: idDeQuem } } : {}),
    ...(f.tipo ? { entities: [...TIPOS[f.tipo].tabelas] } : {}),
    ...(f.periodo !== "tudo" ? { since: inicioDoDia(addDays(hoje, 1 - Number(f.periodo)), fuso) } : {}),
    ...(antes ? { before: antes } : {}),
  };
}

export async function carregarPagina(deps: Deps, familyId: FamilyId, filtros: Filtros, antes?: string): Promise<Historico> {
  const [familia, criancas, responsaveis] = await Promise.all([
    deps.families.findById(familyId),
    deps.children.listByFamily(familyId),
    deps.guardians.listByFamily(familyId),
  ]);
  const fuso = familia?.timezone ?? "America/Sao_Paulo";
  const hoje = deps.clock.today(fuso);
  const registros = await deps.history.list(familyId, filtroDoRepositorio(filtros, hoje, fuso, antes));
  const pagina = registros.slice(0, POR_PAGINA);
  const linhas = await linhasDoHistorico(deps, pagina, {
    responsaveis: new Map(responsaveis.map((g) => [g.id, g.name])),
    criancas: new Map(criancas.map((c) => [c.id, c.name])),
    hoje,
    fuso,
  });
  return {
    linhas,
    ...(registros.length > POR_PAGINA ? { mais: pagina.at(-1)!.id } : {}),
    hoje,
    criancas: criancas.map((c) => ({ id: c.id, nome: c.name, cor: c.robotColor })),
    responsaveis: responsaveis.map((g) => ({ id: g.id, nome: g.name })),
  };
}
