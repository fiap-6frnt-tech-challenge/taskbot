import { redirect } from "next/navigation";
import { getSessao } from "@/infra/container";
import { FilaDeConfirmacao } from "@/modules/fila";

export const dynamic = "force-dynamic";

export default async function FilaPage() {
  const { deps, responsavel } = await getSessao();
  if (!responsavel) redirect("/entrar?voltar=/fila");
  const fila = await deps.completions.listAwaitingByFamily(responsavel.familyId);
  return <FilaDeConfirmacao fila={fila} />;
}
