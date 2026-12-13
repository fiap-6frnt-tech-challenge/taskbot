import type { DayPeriod, MyDay } from "@taskbot/domain";
import { Botao } from "@taskbot/ui";
import { diaDaSemana, DIAS_DA_SEMANA, TIPOS_DE_COMPROMISSO } from "@/shared/textos";

const PERIODOS: Record<DayPeriod, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };

/** Meu dia: linha do tempo manhã/tarde/noite com uma atividade em destaque. */
export function MeuDia({ dia }: { dia: MyDay }) {
  return (
    <main className="pagina" data-modo={dia.mode}>
      <h1>Hoje, {dia.child.name}</h1>
      {dia.highlight && (
        <section className="cartao" aria-label="Agora">
          <p>Agora</p>
          <h2>{dia.highlight.task.title}</h2>
          <Botao tamanho="grande">Começar</Botao>
        </section>
      )}
      {(Object.keys(PERIODOS) as DayPeriod[]).map((periodo) => (
        <section key={periodo}>
          <h2>{PERIODOS[periodo]}</h2>
          <ul>
            {dia.periods[periodo].map(({ task, situation }) => (
              <li key={task.id}>
                {task.time && <span>{task.time} · </span>}
                {task.title}
                {situation === "feita" && " ✓"}
                {situation === "aguardando" && " (aguardando)"}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {dia.schoolEvents.length > 0 && (
        <section>
          <h2>Da escola</h2>
          <ul>
            {dia.schoolEvents.map((e) => (
              <li key={e.id}>
                {e.date === dia.date ? "Hoje" : DIAS_DA_SEMANA[diaDaSemana(e.date)]} · {TIPOS_DE_COMPROMISSO[e.kind]}: {e.title}
                {e.time && `, ${e.time.replace(":", "h")}`}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
