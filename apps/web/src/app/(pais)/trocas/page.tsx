import type { Metadata } from "next";
import Link from "next/link";
import { classesDoBotao, EstadoDaTela } from "@taskbot/ui";
import { exigirResponsavel } from "@/infra/container";
import { AtualizarEmTempoReal } from "@/infra/tempo-real";
import { carregarTrocas, ehPeriodo, Trocas } from "@/modules/trocas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Trocas e extrato · TaskBot" };

export default async function TrocasPage({ searchParams }: PageProps<"/trocas">) {
  const { deps, responsavel } = await exigirResponsavel("/trocas");
  const busca = await searchParams;
  const dados = await carregarTrocas(deps, responsavel.familyId, {
    crianca: typeof busca.crianca === "string" ? busca.crianca : undefined,
    periodo: ehPeriodo(busca.periodo) ? busca.periodo : "semana",
  });
  if (!dados) {
    return (
      <main className="pagina">
        <EstadoDaTela
          tipo="sem_itens"
          titulo="Nenhuma criança na família ainda"
          texto="Cadastre as crianças em Família para acompanhar as peças e os pedidos de troca delas aqui."
          acao={
            <Link href="/familia" className={classesDoBotao()}>
              Ir para Família
            </Link>
          }
        />
      </main>
    );
  }
  return <Trocas dados={dados} tempoReal={<AtualizarEmTempoReal familyId={responsavel.familyId} />} />;
}
