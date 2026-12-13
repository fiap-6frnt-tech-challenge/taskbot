import type { CSSProperties } from "react";
import type { DayStatus, SchoolEvent } from "@taskbot/domain";
import { Icone } from "@taskbot/ui";
import { plural } from "@/shared/textos";
import { diaPorExtenso, resumoDoDia, rotuloDoDia, totalDoDia } from "./textos";
import s from "./painel.module.css";

function Barra({ dia, maior }: { dia: DayStatus; maior: number }) {
  const total = totalDoDia(dia);
  if (total === 0) return <span className={s.barraVazia} />;
  // Pendente (hoje) e não realizada (dias que passaram) nunca aparecem no mesmo dia: dividem o tom neutro
  const partes = [
    { classe: s.parteFeito, quantidade: dia.feito },
    { classe: s.parteAguardando, quantidade: dia.aguardando },
    { classe: s.parteAFazer, quantidade: dia.pendente + dia.naoRealizada },
  ].filter((p) => p.quantidade > 0);
  return (
    <span className={s.barra} style={{ "--altura": total / maior } as CSSProperties}>
      {partes.map((p) => (
        <span key={p.classe} className={p.classe} style={{ flexGrow: p.quantidade }} />
      ))}
    </span>
  );
}

function Contagem({ dia, futuro, hoje }: { dia: DayStatus; futuro: boolean; hoje: boolean }) {
  const total = totalDoDia(dia);
  if (total === 0) return <span className={s.contagem}>Sem tarefas</span>;
  if (futuro) {
    return (
      <span className={s.contagem}>
        {total} <span className={s.palavraLonga}>{plural(total, "prevista", "previstas")}</span>
        <span className={s.palavraCurta}>prev.</span>
      </span>
    );
  }
  return (
    <>
      <span className={s.contagem}>
        {dia.feito}/{total}
      </span>
      {dia.aguardando > 0 && (
        <span className={s.extra}>
          ⏳︎ {dia.aguardando} <span className={s.palavraLonga}>aguardando</span>
        </span>
      )}
      {hoje && dia.pendente > 0 && <span className={`${s.extra} ${s.palavraLonga}`}>{dia.pendente} a fazer</span>}
      {dia.naoRealizada > 0 && (
        <span className={s.extra}>
          ○ {dia.naoRealizada} <span className={s.palavraLonga}>{plural(dia.naoRealizada, "não realizada", "não realizadas")}</span>
        </span>
      )}
    </>
  );
}

export interface SemanaComAgendaProps {
  nome: string;
  dias: DayStatus[];
  hoje: string;
  eventos: SchoolEvent[];
}

/** As barras são só visuais (aria-hidden): o leitor de tela lê a tabela, com os mesmos números e a agenda. */
export function SemanaComAgenda({ nome, dias, hoje, eventos }: SemanaComAgendaProps) {
  const maior = Math.max(1, ...dias.filter((d) => d.date <= hoje).map(totalDoDia));
  const eventosDo = (data: string) => eventos.filter((e) => e.date === data);
  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby="semana-titulo">
      <h2 id="semana-titulo" className={s.tituloDoCartao}>
        Semana com a agenda da escola
      </h2>

      <ol className={s.barras} aria-hidden="true">
        {dias.map((dia) => {
          const futuro = dia.date > hoje;
          const ehHoje = dia.date === hoje;
          return (
            <li key={dia.date} className={s.dia}>
              <span className={ehHoje ? s.rotuloDeHoje : s.rotuloDoDia}>
                {rotuloDoDia(dia.date)
                  .split(" ")
                  .map((parte) => (
                    <span key={parte}>{parte} </span>
                  ))}
                {ehHoje && <span className={s.palavraHoje}>· hoje</span>}
              </span>
              {futuro ? <span className={totalDoDia(dia) ? s.prevista : s.barraVazia} /> : <Barra dia={dia} maior={maior} />}
              <Contagem dia={dia} futuro={futuro} hoje={ehHoje} />
              {eventosDo(dia.date).map((e) => (
                <span key={e.id} className={s.evento}>
                  <Icone nome="escola" tamanho={16} />
                  <span className={s.tituloDoEvento}>{e.title}</span>
                </span>
              ))}
            </li>
          );
        })}
      </ol>

      {eventos.length > 0 && (
        <ul className={s.agendaCompacta} aria-hidden="true">
          {eventos.map((e) => (
            <li key={e.id} className={s.evento}>
              <Icone nome="escola" tamanho={16} />
              {rotuloDoDia(e.date)} · {e.title}
            </li>
          ))}
        </ul>
      )}

      <ul className={s.legenda} aria-hidden="true">
        <li>
          <span className={`${s.amostra} ${s.parteFeito}`} />✓ Feito
        </li>
        <li>
          <span className={`${s.amostra} ${s.parteAguardando}`} />
          ⏳︎ Aguardando confirmação
        </li>
        <li>
          <span className={`${s.amostra} ${s.parteAFazer}`} />○ A fazer hoje ou não realizada
        </li>
        <li>
          <span className={`${s.amostra} ${s.prevista}`} />
          Prevista nos próximos dias
        </li>
      </ul>

      <div className={s.oculto}>
        <table>
          <caption>Tarefas da semana de {nome}, por dia, com a agenda da escola</caption>
          <thead>
            <tr>
              <th scope="col">Dia</th>
              <th scope="col">Tarefas</th>
              <th scope="col">Agenda da escola</th>
            </tr>
          </thead>
          <tbody>
            {dias.map((dia) => {
              const total = totalDoDia(dia);
              return (
                <tr key={dia.date}>
                  <th scope="row">
                    {diaPorExtenso(dia.date)}
                    {dia.date === hoje && " (hoje)"}
                  </th>
                  <td>{dia.date > hoje && total > 0 ? `${total} ${plural(total, "prevista", "previstas")}` : resumoDoDia(dia)}</td>
                  <td>{eventosDo(dia.date).map((e) => e.title).join(", ") || "Nada na agenda"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
