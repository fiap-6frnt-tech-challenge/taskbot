"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import type { Task, TaskOccurrence } from "@taskbot/domain";
import { Aviso, AreaDeAvisos, Botao, CartaoDeTarefa, classesDoBotao, type EstadoDoCartao } from "@taskbot/ui";
import { iconeOuPadrao } from "@/shared/textos";
import { agir, pedirAjuda, type AcaoDaTarefa } from "./acoes";
import { PedidoDeAjuda } from "./pedido-de-ajuda";
import s from "./tarefa.module.css";

function estadoDoCartao(occurrence: TaskOccurrence | null): EstadoDoCartao {
  if (!occurrence) return "a_fazer";
  return occurrence.status === "pausada" && occurrence.helpRequested ? "pausada_ajuda" : occurrence.status;
}

/** Figma: Criança · Tarefa guiada. Um passo de cada vez; o último envia. Sem o relógio, que fica no app. */
export function TarefaGuiada({ task, occurrence, date }: { task: Task; occurrence: TaskOccurrence | null; date: string }) {
  const [pendente, iniciar] = useTransition();
  const [erro, setErro] = useState<string>();
  const voltar = useRef<HTMLAnchorElement>(null);
  const estado = estadoDoCartao(occurrence);
  const total = task.steps.length;
  const enviada = estado === "aguardando" || estado === "feita";
  const passo = occurrence?.stepIndex ?? 0;
  const feitas = enviada ? total : passo;
  const ultima = total === 0 || passo >= total - 1;
  const escolhendo = !!task.choices && occurrence?.choice === undefined;

  const fazer = (acao: AcaoDaTarefa, numero = passo) =>
    iniciar(async () => {
      const r = await agir(task.id, date, acao, numero);
      setErro(r.erro);
      // Enviada, a tarefa fica sem botão: o foco vai para o próximo passo, em vez do início da página
      if (acao === "terminar" && !r.erro) voltar.current?.focus();
    });

  // Os mesmos rótulos do app, nos dois modos
  const rotulo =
    estado === "em_andamento" ? (ultima ? "Terminei" : "Fiz este passo") : estado === "pausada_ajuda" ? "Voltar à tarefa" : estado === "pausada" ? "Continuar" : undefined;
  const acao: AcaoDaTarefa = estado === "a_fazer" ? "comecar" : estado === "em_andamento" ? (ultima ? "terminar" : "passo") : "continuar";
  return (
    <main className={s.pagina}>
      <header className={s.topo}>
        <div>
          <p className={s.sobrelinha}>Tarefa guiada</p>
          <h1 className={s.titulo}>Um passo de cada vez</h1>
        </div>
        <Link ref={voltar} href="/meu-dia" className={classesDoBotao("neutro")}>
          ← Voltar ao dia
        </Link>
      </header>

      {escolhendo ? (
        <section className={`cartao ${s.escolha}`} aria-labelledby="escolha">
          <h2 id="escolha">Eu escolho! Qual você quer fazer?</h2>
          <div className={s.opcoes}>
            {task.choices!.map((opcao, i) => (
              <Botao key={i} estilo="neutro" tamanho="grande" carregando={pendente} onClick={() => fazer("escolher", i)}>
                {opcao.title}
              </Botao>
            ))}
          </div>
        </section>
      ) : (
        <div className={s.grade}>
          <CartaoDeTarefa
            titulo={task.title}
            icone={iconeOuPadrao(task.icon)}
            habilidade={task.skill}
            estado={estado}
            feitas={feitas}
            total={total}
            passo={task.steps[passo]?.title}
            duracao={task.durationMinutes ? `${task.durationMinutes} min` : undefined}
            pecas={task.pieces}
            onAcao={() => fazer(acao)}
            rotuloAcao={rotulo}
            carregando={pendente}
          />
          {total > 0 && (
            <section className={`cartao ${s.passos}`} aria-labelledby="passos">
              <h2 id="passos">Todos os passos</h2>
              <ol>
                {task.steps.map((etapa, i) => {
                  const feito = i < feitas;
                  const atual = !enviada && i === passo && estado !== "a_fazer";
                  return (
                    <li key={i} className={atual ? s.atual : undefined} aria-current={atual ? "step" : undefined}>
                      <span className={feito ? s.marcaFeita : s.marca} aria-hidden="true">
                        {feito ? "✓" : i + 1}
                      </span>
                      <span>
                        {etapa.title}
                        {feito && <span className={s.oculto}> (feito)</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
        </div>
      )}

      <AreaDeAvisos>
        {erro && (
          <Aviso tipo="erro" onFechar={() => setErro(undefined)}>
            {erro}
          </Aviso>
        )}
      </AreaDeAvisos>
      {/* Na tarefa, o pedido pausa a tarefa; já enviada, vira um pedido geral */}
      <PedidoDeAjuda pedir={() => (enviada || escolhendo ? pedirAjuda() : agir(task.id, date, "ajuda", passo))} />
    </main>
  );
}
