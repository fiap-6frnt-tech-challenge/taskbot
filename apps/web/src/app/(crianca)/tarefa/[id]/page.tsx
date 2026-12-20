import type { Metadata } from "next";
import Link from "next/link";
import { classesDoBotao, EstadoDaTela } from "@taskbot/ui";
import { exigirCrianca } from "@/infra/crianca";
import { carregarTarefa, TarefaGuiada } from "@/modules/tarefa";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Tarefa guiada · TaskBot" };

export default async function TarefaPage({ params, searchParams }: PageProps<"/tarefa/[id]">) {
  const { id } = await params;
  const { data } = await searchParams;
  const { deps, childId } = await exigirCrianca();
  const tarefa = typeof data === "string" && /^\d{4}-\d{2}-\d{2}$/.test(data) ? await carregarTarefa(deps, id, data, childId).catch(() => null) : null;
  if (!tarefa || typeof data !== "string") {
    return (
      <main className="pagina">
        <EstadoDaTela
          tipo="sem_itens"
          titulo="Esta tarefa saiu do dia"
          texto="Veja o que mais tem para hoje."
          acao={
            <Link href="/meu-dia" className={classesDoBotao()}>
              Voltar ao dia
            </Link>
          }
        />
      </main>
    );
  }
  return <TarefaGuiada task={tarefa.task} occurrence={tarefa.occurrence} date={data} />;
}
