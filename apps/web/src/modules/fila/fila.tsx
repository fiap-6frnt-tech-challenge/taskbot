"use client";

import { startTransition, useCallback, useEffect, useOptimistic, useState } from "react";
import { unstable_rethrow, useRouter } from "next/navigation";
import type { Autonomy } from "@taskbot/domain";
import { AreaDeAvisos, Aviso, Botao, EstadoDaTela, Icone, LinhaDeAprovacao, LinhaDeTarefa } from "@taskbot/ui";
import { aprovar, aprovarSelecionadas, desfazerAprovacao, revisarJuntos } from "./acoes";
import { propsDaLinha, useFocoDaFila } from "./foco";
import { INDISPONIVEL, mensagemDaFalha, mensagemDoLote, type Mensagem } from "./mensagens";
import type { ItemAprovado, ItemDaFila, VisaoDaFila } from "./textos";
import s from "./fila.module.css";

type Acao = "aprovando" | "revisando" | "desfazendo";

const LOTE = "lote";

export function Fila({ aguardando, aprovadas, fuso, proximoPrazo }: VisaoDaFila) {
  const router = useRouter();
  const [autonomias, setAutonomias] = useState<Record<string, Autonomy>>({});
  const [selecionadas, setSelecionadas] = useState<readonly string[]>([]);
  const [mensagem, setMensagem] = useState<Mensagem | null>(null);
  const [acoes, marcar] = useOptimistic<Record<string, Acao>, Record<string, Acao>>({}, (atual, novas) => ({ ...atual, ...novas }));
  const fecharMensagem = useCallback(() => setMensagem(null), []);
  const { titulo, area } = useFocoDaFila(aguardando.map((i) => i.id));

  useEffect(() => {
    if (proximoPrazo === undefined) return;
    const timer = setTimeout(() => router.refresh(), proximoPrazo);
    return () => clearTimeout(timer);
  }, [aprovadas, proximoPrazo, router]);

  const total = aguardando.length;
  const autonomiaDe = (item: ItemDaFila) => autonomias[item.id] ?? item.autonomia;
  const marcadas = aguardando.filter((i) => selecionadas.includes(i.id));
  const todasMarcadas = marcadas.length === total;

  function executar(ids: string[], acao: Acao, tarefa: () => Promise<Mensagem>) {
    startTransition(async () => {
      marcar(Object.fromEntries(ids.map((id) => [id, acao])));
      let resultado: Mensagem;
      try {
        resultado = await tarefa();
      } catch (e) {
        unstable_rethrow(e);
        resultado = INDISPONIVEL;
      }
      startTransition(() => {
        setMensagem(resultado);
        if (resultado.tipo !== "erro") setSelecionadas((atual) => atual.filter((id) => !ids.includes(id)));
      });
    });
  }

  const aprovarUma = (item: ItemDaFila) =>
    executar([item.id], "aprovando", async () => {
      const { falha } = await aprovar(item.id, autonomiaDe(item));
      return falha ? mensagemDaFalha(falha, item.titulo, fuso) : { tipo: "sucesso", texto: `Aprovada: ${item.titulo} · ${item.crianca}.` };
    });

  const revisar = (item: ItemDaFila) =>
    executar([item.id], "revisando", async () => {
      const { falha } = await revisarJuntos(item.id);
      if (falha) return mensagemDaFalha(falha, item.titulo, fuso);
      return { tipo: "informacao", texto: `${item.titulo} voltou para ${item.crianca} revisar com você. Nada foi tirado.` };
    });

  const desfazer = (item: ItemAprovado) =>
    executar([item.id], "desfazendo", async () => {
      const { falha } = await desfazerAprovacao(item.id);
      return falha ? mensagemDaFalha(falha, item.titulo, fuso) : { tipo: "informacao", texto: `Aprovação desfeita: ${item.titulo} voltou para a fila.` };
    });

  function aprovarMarcadas() {
    const itens = marcadas.filter((i) => !acoes[i.id]);
    if (itens.length === 0) {
      setMensagem({ tipo: "informacao", texto: "Marque as tarefas que quer aprovar ou use “Selecionar todas”." });
      return;
    }
    executar([LOTE, ...itens.map((i) => i.id)], "aprovando", async () => {
      const r = await aprovarSelecionadas(itens.map((i) => ({ id: i.id, autonomia: autonomiaDe(i), pediuAjuda: i.pediuAjuda })));
      if (r.falha) return mensagemDaFalha(r.falha, "Aprovar selecionadas", fuso);
      return mensagemDoLote(r.dados, (id) => itens.find((i) => i.id === id)?.titulo ?? "Uma tarefa", fuso);
    });
  }

  return (
    <main className={s.pagina} {...area}>
      <header className={s.cabecalho}>
        <div>
          <p className={s.sobrelinha}>Fila de confirmação</p>
          <h1 ref={titulo} tabIndex={-1} className={s.titulo}>
            {total === 0 ? "Nada para confirmar" : `${total} para confirmar`}
          </h1>
        </div>
        {total > 0 && (
          <div className={s.lote}>
            <Botao estilo="fantasma" onClick={() => setSelecionadas(todasMarcadas ? [] : aguardando.map((i) => i.id))}>
              {todasMarcadas ? "Limpar seleção" : "Selecionar todas"}
            </Botao>
            <Botao icone={<Icone nome="check" />} carregando={acoes[LOTE] !== undefined} onClick={(e) => e.detail < 2 && aprovarMarcadas()}>
              {acoes[LOTE] ? "Aprovando…" : `Aprovar selecionadas${marcadas.length > 0 ? ` (${marcadas.length})` : ""}`}
            </Botao>
          </div>
        )}
      </header>

      {total === 0 ? (
        <EstadoDaTela tipo="vazio" titulo="Tudo confirmado por aqui" texto="Quando uma criança enviar uma tarefa, ela aparece nesta fila." />
      ) : (
        <>
          <p className={s.explicacao}>
            Diga como foi: isso faz a peça do robô evoluir. As peças da loja são as mesmas em qualquer caso. “Revisar juntos” devolve a tarefa sem
            tirar nada.
          </p>
          <ul className={`cartao ${s.linhas}`} aria-label="Tarefas para confirmar">
            {aguardando.map((item) => {
              const acao = acoes[item.id];
              return (
                <li key={item.id} {...propsDaLinha(item.id)}>
                  <LinhaDeAprovacao
                    titulo={`${item.titulo} · ${item.crianca}`}
                    icone={item.icone}
                    detalhe={item.detalhe}
                    pediuAjuda={item.pediuAjuda}
                    autonomia={autonomiaDe(item)}
                    onAutonomia={(a) => setAutonomias((atual) => ({ ...atual, [item.id]: a }))}
                    selecionada={selecionadas.includes(item.id)}
                    onSelecionar={(sim) => setSelecionadas((atual) => (sim ? [...atual, item.id] : atual.filter((id) => id !== item.id)))}
                    onRevisar={item.podeRevisar ? () => revisar(item) : undefined}
                    onAprovar={() => aprovarUma(item)}
                    acao={acao === "desfazendo" ? undefined : acao}
                  />
                </li>
              );
            })}
          </ul>
        </>
      )}

      <section className={`cartao ${s.aprovadas}`} aria-labelledby="aprovadas-hoje">
        <h2 id="aprovadas-hoje" className={s.tituloDoCartao}>
          Aprovadas hoje
        </h2>
        {aprovadas.length === 0 ? (
          <p className={s.explicacao}>Nenhuma aprovação manual hoje.</p>
        ) : (
          <ul className={s.lista}>
            {aprovadas.map((item) => {
              const nome = `${item.titulo} · ${item.crianca}`;
              const desfazendo = acoes[item.id] === "desfazendo";
              const textoDeDesfazer = desfazendo ? "Desfazendo…" : `Desfazer · até ${item.desfazerAte}`;
              return (
                <li key={item.id} data-linha={item.id}>
                  <LinhaDeTarefa
                    titulo={nome}
                    icone={item.icone}
                    detalhe={item.detalhe}
                    status="feita"
                    textoDoStatus="Aprovada"
                    acoes={
                      item.desfazerAte && (
                        <Botao
                          estilo="fantasma"
                          tamanho="mini"
                          carregando={desfazendo}
                          onClick={() => desfazer(item)}
                          aria-label={`${textoDeDesfazer}: ${nome}`}
                        >
                          {textoDeDesfazer}
                        </Botao>
                      )
                    }
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <AreaDeAvisos>
        {mensagem && (
          <Aviso key={mensagem.texto} tipo={mensagem.tipo} onFechar={fecharMensagem}>
            {mensagem.texto}
          </Aviso>
        )}
      </AreaDeAvisos>
    </main>
  );
}
