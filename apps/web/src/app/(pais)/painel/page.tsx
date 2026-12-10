import type { Metadata } from "next";
import Link from "next/link";
import { getRobotPanel, getTodayBoard, getWeekBoard } from "@taskbot/domain";
import { classesDoBotao, EstadoDaTela } from "@taskbot/ui";
import { exigirResponsavel } from "@/infra/container";
import { AtualizarComAlertas } from "@/infra/tempo-real";
import { ehAviso, PainelSemana } from "@/modules/painel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Painel da semana · TaskBot" };

export default async function PainelPage({ searchParams }: PageProps<"/painel">) {
  const { deps, responsavel } = await exigirResponsavel("/painel");
  const busca = await searchParams;
  const familyId = responsavel.familyId;
  const semana = await getWeekBoard(deps, { familyId });
  const crianca = semana.find((c) => c.childId === busca.crianca) ?? semana[0];
  if (!crianca) {
    return (
      <main className="pagina">
        <EstadoDaTela
          tipo="sem_itens"
          titulo="Nenhuma criança na família ainda"
          texto="Cadastre as crianças em Família para acompanhar a semana delas aqui."
          acao={
            <Link href="/familia" className={classesDoBotao()}>
              Ir para Família
            </Link>
          }
        />
      </main>
    );
  }
  const alvo = { familyId, childId: crianca.childId };
  const [hoje, robo] = "tasksV2" in deps ? await Promise.all([getTodayBoard(deps, alvo), getRobotPanel(deps, alvo)]) : [null, null];
  return (
    <PainelSemana
      semana={semana}
      crianca={crianca}
      hoje={hoje}
      robo={robo}
      aviso={ehAviso(busca.aviso) ? busca.aviso : undefined}
      tempoReal={<AtualizarComAlertas familyId={familyId} />}
    />
  );
}
