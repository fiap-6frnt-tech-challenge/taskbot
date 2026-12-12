import type { Metadata } from "next";
import { exigirResponsavel } from "@/infra/container";
import { FilaDeConfirmacao } from "@/modules/fila";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fila de confirmação · TaskBot" };

export default async function FilaPage() {
  const { deps, responsavel } = await exigirResponsavel("/fila");
  const fila = await deps.occurrences.listAwaitingByFamily(responsavel.familyId);
  // TODO: aprovar com 1 toque (approveCompletion) e em lote (approveInBatch) via Server Actions (S2-06)
  return <FilaDeConfirmacao fila={fila} />;
}
