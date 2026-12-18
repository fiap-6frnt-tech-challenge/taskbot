"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { DayPeriod, MyDay, MyDayItem } from "@taskbot/domain";
import {
  CartaoDeEstatistica, CartaoDeTarefa, ContadorDePecas, EstadoDaTela, Icone, ItemDaLinhaDoTempo, LinhaDeMissao, Mascote,
  type EstadoDoCartao, type StatusTarefa,
} from "@taskbot/ui";
import { PedidoDeAjuda, pedirAjuda } from "@/modules/tarefa";
import { diaDaSemana, DIAS_DA_SEMANA, HABILIDADES, iconeOuPadrao, TIPOS_DE_COMPROMISSO } from "@/shared/textos";
import s from "./meu-dia.module.css";

const PERIODOS: { id: DayPeriod; nome: string; horas: string }[] = [
  { id: "manha", nome: "Manhã", horas: "06h–12h" },
  { id: "tarde", nome: "Tarde", horas: "12h–18h" },
  { id: "noite", nome: "Noite", horas: "18h–21h" },
];

const enderecoDaTarefa = (item: MyDayItem) => `/tarefa/${encodeURIComponent(item.task.id)}?data=${item.date}`;

function status(item: MyDayItem): StatusTarefa {
  return item.situation === "pausada" && item.occurrence?.helpRequested ? "pausada_ajuda" : item.situation;
}

function estadoDoCartao(item: MyDayItem): EstadoDoCartao {
  const s = status(item);
  return s === "em_andamento" || s === "pausada" || s === "pausada_ajuda" || s === "em_revisao" || s === "feita" || s === "aguardando" ? s : "a_fazer";
}

function titulo(item: MyDayItem) {
  return item.task.choices && item.occurrence?.choice === undefined ? "Eu escolho! Qual você quer fazer?" : item.task.title;
}

function detalhe(item: MyDayItem) {
  const { task } = item;
  return [task.time, task.durationMinutes ? `${task.durationMinutes} min` : undefined, `${task.pieces} ${task.pieces === 1 ? "peça" : "peças"}`]
    .filter(Boolean)
    .join(" · ");
}

function dataPorExtenso(data: string) {
  return new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${data}T12:00:00Z`)).toUpperCase();
}

export interface MeuDiaProps {
  dia: MyDay;
  /** Peças disponíveis. */
  saldo: number;
  /** "73%" das tarefas feitas por conta própria, ou "—". */
  propria: string;
  agora: DayPeriod;
}

/** Figma: Criança · Meu dia (Ateliê) e Missões de hoje (Laboratório). No modo simples, só a próxima tarefa. */
export function MeuDia({ dia, saldo, propria, agora }: MeuDiaProps) {
  const router = useRouter();
  const laboratorio = dia.mode === "laboratorio";
  const simples = dia.child.preferences.complexity === "simples";
  const itens = PERIODOS.flatMap(({ id }) => dia.periods[id]);
  const concluidas = itens.filter((item) => item.situation === "feita").length;
  const destaque = dia.highlight;
  const passo = destaque?.occurrence?.stepIndex ?? 0;

  return (
    <main className={s.pagina}>
      <header className={s.topo}>
        <div>
          <p className={s.sobrelinha}>{laboratorio ? `${dia.child.name} · ${dataPorExtenso(dia.date)}` : dataPorExtenso(dia.date)}</p>
          <h1 className={s.titulo}>{laboratorio ? "Missões de hoje" : `Oi, ${dia.child.name}! O que vamos montar hoje?`}</h1>
        </div>
        {laboratorio ? (
          <div className={s.estatisticas}>
            <CartaoDeEstatistica valor={`${concluidas}/${itens.length}`} rotulo="missões concluídas" />
            <CartaoDeEstatistica valor={propria} rotulo="por conta própria" />
            <CartaoDeEstatistica valor={String(saldo)} rotulo="peças disponíveis" />
          </div>
        ) : (
          <ContadorDePecas quantidade={saldo} />
        )}
      </header>

      {destaque ? (
        <CartaoDeTarefa
          titulo={titulo(destaque)}
          icone={iconeOuPadrao(destaque.task.icon)}
          habilidade={destaque.task.skill}
          estado={estadoDoCartao(destaque)}
          feitas={passo}
          total={destaque.task.steps.length}
          passo={destaque.task.steps[passo]?.title}
          duracao={destaque.task.durationMinutes ? `${destaque.task.durationMinutes} min` : undefined}
          pecas={destaque.task.pieces}
          detalhe={detalhe(destaque)}
          grande={simples}
          onAcao={() => router.push(enderecoDaTarefa(destaque))}
          rotuloAcao={destaque.task.choices && destaque.occurrence?.choice === undefined ? "Escolher" : destaque.situation === "a_fazer" ? undefined : "Continuar"}
        />
      ) : itens.length === 0 ? (
        <EstadoDaTela tipo="vazio" titulo="Dia livre!" texto="Hoje não tem tarefa na rotina." />
      ) : (
        <EstadoDaTela tipo="vazio" titulo="Tudo em dia!" texto="As tarefas de hoje já foram feitas ou enviadas." />
      )}

      {!simples && (
        <>
          {!laboratorio && (
            <section className={`cartao ${s.mensagem}`} aria-label={`Recado de ${dia.child.robotName}`}>
              <Mascote expressao="incentivo" tamanho={56} nome={dia.child.robotName} cor={dia.child.robotColor} descricao="" />
              <p>{dia.child.robotName}: cada tarefa que você faz sozinha vira peça para mim.</p>
            </section>
          )}

          {dia.schoolEvents.length > 0 && (
            <section className={`cartao ${s.escola}`} aria-labelledby="da-escola">
              <Icone nome="escola" tamanho={32} />
              <h2 id="da-escola">Da escola</h2>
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

          <div className={laboratorio ? s.missoes : s.periodos}>
            {PERIODOS.filter(({ id }) => dia.periods[id].length > 0).map(({ id, nome, horas }) => (
              <section key={id} className={s.periodo} aria-labelledby={`periodo-${id}`}>
                <h2 id={`periodo-${id}`} className={s.nomeDoPeriodo}>
                  {nome} <span className={s.horas}>{agora === id ? `${horas} · agora` : horas}</span>
                </h2>
                <ul className={s.lista}>
                  {dia.periods[id].map((item) => (
                    <li key={item.task.id}>
                      {laboratorio ? (
                        <LinhaDeMissao
                          horario={item.task.time ?? ""}
                          titulo={titulo(item)}
                          icone={iconeOuPadrao(item.task.icon)}
                          habilidade={item.task.skill}
                          detalhe={detalhe(item)}
                          nivel={{ texto: HABILIDADES[item.task.skill], progresso: 0 }}
                          acao={item.situation === "feita" ? "concluida" : item.situation === "aguardando" ? "enviada" : "iniciar"}
                          onIniciar={() => router.push(enderecoDaTarefa(item))}
                        />
                      ) : (
                        <Link href={enderecoDaTarefa(item)} className={s.item}>
                          <ItemDaLinhaDoTempo
                            titulo={titulo(item)}
                            icone={iconeOuPadrao(item.task.icon)}
                            habilidade={item.task.skill}
                            detalhe={detalhe(item)}
                            status={status(item)}
                          />
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}

      <PedidoDeAjuda pedir={pedirAjuda} />
    </main>
  );
}
