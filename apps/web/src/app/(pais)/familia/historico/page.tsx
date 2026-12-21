import type { Metadata } from "next";
import { exigirResponsavel } from "@/infra/container";
import { carregarPagina, Historico, lerFiltros } from "@/modules/historico";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Quem fez o quê · TaskBot" };

export default async function HistoricoPage({ searchParams }: PageProps<"/familia/historico">) {
  const { deps, responsavel } = await exigirResponsavel("/familia/historico");
  const filtros = lerFiltros(await searchParams);
  return <Historico dados={await carregarPagina(deps, responsavel.familyId, filtros)} filtros={filtros} />;
}
