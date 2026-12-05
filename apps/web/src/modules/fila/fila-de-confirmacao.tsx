import type { LegacyTaskCompletion } from "@taskbot/domain";

/** Fila de confirmação: conclusões que esperam um responsável. */
export function FilaDeConfirmacao({ fila }: { fila: LegacyTaskCompletion[] }) {
  return (
    <main className="pagina">
      <h1>{fila.length} para confirmar</h1>
      {fila.length === 0 && <p>Tudo confirmado por aqui.</p>}
    </main>
  );
}
