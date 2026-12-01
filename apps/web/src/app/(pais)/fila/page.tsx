import { container, DEMO_FAMILY_ID } from "@/infra/container";
import { FilaDeConfirmacao } from "@/modules/fila";

export const dynamic = "force-dynamic";

export default async function FilaPage() {
  const fila = await container.deps.completions.listAwaitingByFamily(DEMO_FAMILY_ID);
  // TODO: aprovar com 1 toque (approveCompletion) e em lote (approveInBatch) via Server Actions
  return <FilaDeConfirmacao fila={fila} />;
}
