import type { Metadata } from "next";
import { exigirResponsavel } from "@/infra/container";
import { AtualizarEmTempoReal } from "@/infra/tempo-real";
import { Alertas, carregarAlertas } from "@/modules/alertas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Alertas · TaskBot" };

export default async function AlertasPage() {
  const { deps, responsavel } = await exigirResponsavel("/alertas");
  return <Alertas dados={await carregarAlertas(deps, responsavel.familyId)} tempoReal={<AtualizarEmTempoReal familyId={responsavel.familyId} />} />;
}
