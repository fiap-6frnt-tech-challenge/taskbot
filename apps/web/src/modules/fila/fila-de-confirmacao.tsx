import type { TaskCompletion } from "@taskbot/domain";
import { aprovar } from "./acoes";

/** Fila de confirmação: conclusões que esperam um responsável. */
export function FilaDeConfirmacao({ fila }: { fila: TaskCompletion[] }) {
  return (
    <main className="pagina">
      <h1>{fila.length} para confirmar</h1>
      {fila.length === 0 && <p>Tudo confirmado por aqui.</p>}
      <ul>
        {fila.map((c) => (
          <li key={c.id} data-conclusao={c.id}>
            {c.date}
            <form action={aprovar}>
              <input type="hidden" name="conclusao" value={c.id} />
              <input type="hidden" name="autonomia" value="sozinho" />
              <button type="submit">Aprovar</button>
            </form>
          </li>
        ))}
      </ul>
    </main>
  );
}
