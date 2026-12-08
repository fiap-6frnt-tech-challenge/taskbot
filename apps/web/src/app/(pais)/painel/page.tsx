import type { Metadata } from "next";
import { getWeekBoard } from "@taskbot/domain";
import { exigirResponsavel } from "@/infra/container";
import { PainelSemana } from "@/modules/painel";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Painel da semana · TaskBot" };

export default async function PainelPage() {
  const { deps, responsavel } = await exigirResponsavel("/painel");
  const semana = await getWeekBoard(deps, { familyId: responsavel.familyId });
  return <PainelSemana semana={semana} />;
}
