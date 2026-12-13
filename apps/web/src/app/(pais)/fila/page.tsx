import type { Metadata } from "next";
import { getConfirmationQueue } from "@taskbot/domain";
import { exigirResponsavel } from "@/infra/container";
import { AtualizarEmTempoReal } from "@/infra/tempo-real";
import { FilaDeConfirmacao } from "@/modules/fila";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fila de confirmação · TaskBot" };

export default async function FilaPage() {
  const { deps, responsavel } = await exigirResponsavel("/fila");
  const fila = await getConfirmationQueue(deps, { familyId: responsavel.familyId });
  return <FilaDeConfirmacao fila={fila} agora={deps.clock.now()} tempoReal={<AtualizarEmTempoReal familyId={responsavel.familyId} />} />;
}
