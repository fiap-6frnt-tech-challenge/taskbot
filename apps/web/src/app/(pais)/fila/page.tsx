import { container, DEMO_FAMILY_ID } from "@/infra/container";

export const dynamic = "force-dynamic";

export default async function FilaPage() {
  const fila = await container.deps.completions.listAwaitingByFamily(DEMO_FAMILY_ID);
  return (
    <main className="pagina">
      <h1>{fila.length} para confirmar</h1>
      {fila.length === 0 && <p>Tudo confirmado por aqui.</p>}
      {/* TODO: aprovar com 1 toque (approveCompletion) e em lote (approveInBatch) via Server Actions */}
    </main>
  );
}
