import type { ChildWeek } from "@taskbot/domain";

const DIAS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

/** Painel da semana: feito, aguardando e pendente por filho e por dia. */
export function PainelSemana({ semana }: { semana: ChildWeek[] }) {
  return (
    <main className="pagina">
      <h1>Como está a semana</h1>
      {semana.map((filho) => (
        <section key={filho.childId} className="cartao" style={{ marginBottom: 16 }}>
          <h2>{filho.name}</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">Dia</th>
                <th scope="col">Feito</th>
                <th scope="col">Aguardando</th>
                <th scope="col">Pendente</th>
                <th scope="col">Não realizada</th>
              </tr>
            </thead>
            <tbody>
              {filho.days.map((d, i) => (
                <tr key={d.date}>
                  <th scope="row">{DIAS[i]}</th>
                  <td>{d.feito}</td>
                  <td>{d.aguardando}</td>
                  <td>{d.pendente}</td>
                  <td>{d.naoRealizada}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {filho.schoolEvents.length > 0 && (
            <p>Agenda: {filho.schoolEvents.map((e) => `${e.title} (${e.date})`).join(", ")}</p>
          )}
        </section>
      ))}
    </main>
  );
}
