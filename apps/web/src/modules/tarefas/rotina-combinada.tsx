import Link from "next/link";
import type { ReactNode } from "react";
import type { Task } from "@taskbot/domain";
import { Botao, classesDoBotao, EstadoDaTela, Icone, Selecao, type NomeIcone } from "@taskbot/ui";
import { ICONES } from "@taskbot/ui/ilustracoes";
import { detalheDaTarefa, PERIODOS, resumoDaRecorrencia } from "./formulario";
import s from "./tarefas.module.css";

export interface FiltrosDasTarefas {
  crianca?: string;
  periodo?: string;
}

export interface RotinaCombinadaProps {
  /** Só as versões vigentes, já filtradas e em ordem. */
  tarefas: Task[];
  /** Quantas a família tem sem os filtros, para diferenciar "nenhuma tarefa" de "nenhuma com esses filtros". */
  total: number;
  criancas: { id: string; nome: string }[];
  filtros: FiltrosDasTarefas;
  /** Série aberta no editor. */
  selecionada?: string;
  aviso?: "salva" | "hoje" | "arquivada";
  editor?: ReactNode;
}

/** Monta o endereço da tela mantendo os filtros. */
export function enderecoDasTarefas(params: Record<string, string | undefined>) {
  const busca = new URLSearchParams(Object.entries(params).filter((p): p is [string, string] => Boolean(p[1])));
  const texto = busca.toString();
  return texto ? `/tarefas?${texto}` : "/tarefas";
}

/** Ícone gravado que ainda não tem desenho no Design System: o espaço fica, sem trocar por outro desenho. */
function DesenhoDaTarefa({ nome }: { nome: string }) {
  return nome in ICONES ? <Icone nome={nome as NomeIcone} tamanho={36} /> : <span aria-hidden="true" className={s.semDesenho} />;
}

/** Tela "Pais · Tarefas" do Figma: a lista "Rotina combinada" e, ao lado, o painel "Editar tarefa". */
export function RotinaCombinada({ tarefas, total, criancas, filtros, selecionada, aviso, editor }: RotinaCombinadaProps) {
  const nomeDe = (id: string) => criancas.find((c) => c.id === id)?.nome ?? "";
  return (
    <main className={s.pagina}>
      <header className={s.cabecalho}>
        <div>
          <p className={s.sobrelinha}>Tarefas</p>
          <h1 className={s.titulo}>Rotina combinada</h1>
        </div>
        <Link href={enderecoDasTarefas({ ...filtros, nova: "1" })} className={classesDoBotao()}>
          <span aria-hidden="true">+</span> Nova tarefa
        </Link>
      </header>
      {aviso && (
        <p role="status" className={s.status}>
          {
            {
              salva: "Tarefa salva.",
              hoje: "Mudança salva só para hoje. Amanhã a tarefa segue como estava.",
              arquivada: "Tarefa arquivada. Ela não aparece mais na rotina.",
            }[aviso]
          }
        </p>
      )}

      <div className={editor ? s.duasColunas : undefined}>
        <section className={`cartao ${s.lista}`} aria-label="Tarefas da rotina">
          {/* key: a navegação reaproveita o DOM, e a <select> não acompanha um defaultValue novo */}
          <form key={`${filtros.crianca}:${filtros.periodo}`} role="search" aria-label="Filtrar tarefas" className={s.filtros}>
            <Selecao rotulo="Criança" name="crianca" defaultValue={filtros.crianca ?? ""}>
              <option value="">Todas</option>
              {criancas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </Selecao>
            <Selecao rotulo="Período" name="periodo" defaultValue={filtros.periodo ?? ""}>
              <option value="">Todos</option>
              {Object.entries(PERIODOS).map(([valor, nome]) => (
                <option key={valor} value={valor}>
                  {nome}
                </option>
              ))}
            </Selecao>
            <Botao type="submit" estilo="neutro">
              Filtrar
            </Botao>
          </form>

          {tarefas.length === 0 ? (
            <EstadoDaTela
              tipo="sem_itens"
              titulo={total === 0 ? "Nenhuma tarefa ainda" : "Nenhuma tarefa com esses filtros"}
              texto={total === 0 ? "Crie a primeira tarefa da rotina em “Nova tarefa”." : "Escolha outra criança ou outro período."}
            />
          ) : (
            <table className={s.tabela}>
              <caption className={s.oculto}>Tarefas vigentes, por criança e horário</caption>
              <thead>
                <tr>
                  <th scope="col">Tarefa</th>
                  <th scope="col" className={s.larga}>
                    Criança
                  </th>
                  <th scope="col" className={s.larga}>
                    Quando
                  </th>
                  <th scope="col" className={s.larga}>
                    Peças
                  </th>
                  <th scope="col">
                    <span className={s.oculto}>Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tarefas.map((t) => (
                  <tr key={t.id} aria-current={t.seriesId === selecionada ? "true" : undefined}>
                    <th scope="row">
                      <span className={s.celulaTarefa}>
                        <DesenhoDaTarefa nome={t.icon} />
                        <span>
                          <span className={s.nomeDaTarefa}>{t.title}</span>
                          <span className={s.detalhe}>{detalheDaTarefa(t)}</span>
                        </span>
                      </span>
                    </th>
                    <td className={s.larga}>{nomeDe(t.childId)}</td>
                    <td className={s.larga}>
                      <span className={s.hora}>{t.time ?? PERIODOS[t.period]}</span>
                      <span className={s.detalhe}>{resumoDaRecorrencia(t.recurrence)}</span>
                    </td>
                    <td className={s.larga}>{t.pieces}</td>
                    <td className={s.acaoDaLinha}>
                      <Link
                        href={enderecoDasTarefas({ ...filtros, editar: t.seriesId })}
                        className={classesDoBotao("fantasma", "mini")}
                        aria-label={`Editar ${t.title}`}
                      >
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        {editor}
      </div>
    </main>
  );
}
