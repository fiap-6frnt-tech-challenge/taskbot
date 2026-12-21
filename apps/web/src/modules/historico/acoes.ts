"use server";

import { exigirResponsavel } from "@/infra/container";
import { carregarPagina, type PaginaDoHistorico } from "./consulta";
import { lerFiltros, type Filtros } from "./textos";

/** "Carregar dias anteriores": a próxima página com os mesmos filtros; eles vêm do navegador e são validados de novo. */
export async function carregarMais(filtros: Filtros, antes: string): Promise<PaginaDoHistorico | null> {
  const { deps, responsavel } = await exigirResponsavel("/familia/historico");
  try {
    const { linhas, mais } = await carregarPagina(deps, responsavel.familyId, lerFiltros({ ...filtros }), antes);
    return { linhas, ...(mais ? { mais } : {}) };
  } catch (e) {
    console.error(e);
    return null;
  }
}
