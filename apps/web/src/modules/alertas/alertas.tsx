"use client";

import type { AlertMode, AlertPreferenceKind, AlertSettings } from "@taskbot/domain";
import { AlternadorSegmentado, Botao, Icone, Selecao, Selo } from "@taskbot/ui";
import { useState, useTransition, type ReactNode } from "react";
import { marcarTudoComoLido, salvarConfiguracao, type Resposta } from "./acoes";
import type { Alertas as Dados, LinhaDoAlerta } from "./consulta";
import { HORARIOS_DO_RESUMO, MODOS, TIPOS_DE_ALERTA } from "./textos";
import s from "./alertas.module.css";

export function Alertas({ dados, tempoReal }: { dados: Dados; tempoReal?: ReactNode }) {
  const naoVistos = dados.alertas.filter((a) => a.novo).length;
  const [marcando, iniciarMarcacao] = useTransition();
  const [erro, setErro] = useState("");

  function marcarTudo() {
    setErro("");
    iniciarMarcacao(async () => {
      const r = await marcarTudoComoLido();
      if (!r.ok) setErro(r.erro);
    });
  }

  return (
    <main className={s.pagina}>
      {tempoReal}
      <header className={s.cabecalho}>
        <div>
          <p className={s.sobrelinha}>Alertas</p>
          <h1 className={s.titulo}>O que precisa de você</h1>
        </div>
        <Botao estilo="neutro" onClick={marcarTudo} carregando={marcando} disabled={naoVistos === 0}>
          {marcando ? "Marcando…" : "Marcar tudo como lido"}
        </Botao>
      </header>
      {erro && (
        <p role="alert" className={s.erro}>
          {erro}
        </p>
      )}

      <div className={s.duasColunas}>
        <div className={s.coluna}>
          <section className={`cartao ${s.resumo}`} aria-labelledby="resumo-titulo">
            <div className={s.tituloComSelo}>
              <h2 id="resumo-titulo" className={s.tituloDoCartao}>
                {dados.resumo.titulo}
              </h2>
              <span className={s.enviado}>{dados.resumo.enviado}</span>
            </div>
            <ul className={s.itensDoResumo}>
              {dados.resumo.linhas.map((linha) => (
                <li key={linha}>{linha}</li>
              ))}
            </ul>
          </section>

          <section className={`cartao ${s.cartao}`} aria-labelledby="recentes-titulo">
            <h2 id="recentes-titulo" className={s.tituloDoCartao}>
              Recentes
            </h2>
            {dados.alertas.length === 0 ? (
              <p className={s.vazio}>Nenhum alerta por enquanto. Pedidos de ajuda, tarefas para confirmar e pedidos de troca aparecem aqui.</p>
            ) : (
              <ul className={s.lista}>
                {dados.alertas.map((a) => (
                  <Linha key={a.id} alerta={a} />
                ))}
              </ul>
            )}
          </section>
        </div>

        <OQueAvisar configuracao={dados.configuracao} />
      </div>
    </main>
  );
}

function Linha({ alerta }: { alerta: LinhaDoAlerta }) {
  return (
    <li className={s.linha}>
      <span className={s.icone}>
        <Icone nome={alerta.icone} tamanho={28} />
      </span>
      <p className={s.textos}>
        <span className={s.tituloDoAlerta}>{alerta.titulo}</span>
        {alerta.detalhe && <span className={s.detalhe}>{alerta.detalhe}</span>}
      </p>
      <span className={s.lateral}>
        {alerta.novo && <Selo tom={alerta.tipo === "ajuda" ? "ajuda" : "aguardando"}>Novo</Selo>}
        <time dateTime={alerta.em} className={s.hora}>
          {alerta.quando}
        </time>
      </span>
    </li>
  );
}

function OQueAvisar({ configuracao }: { configuracao: AlertSettings }) {
  const [atual, setAtual] = useState(configuracao);
  const [aviso, setAviso] = useState("");
  const [, iniciar] = useTransition();

  // Grava a cada mudança, como em Preferências; se falhar, volta ao que estava
  function gravar(nova: AlertSettings) {
    const antes = atual;
    setAtual(nova);
    setAviso("");
    iniciar(async () => {
      const r: Resposta = await salvarConfiguracao(nova);
      if (r.ok) setAviso("Salvo.");
      else {
        setAtual(antes);
        setAviso(r.erro);
      }
    });
  }

  const mudarModo = (tipo: AlertPreferenceKind, modo: AlertMode) => gravar({ ...atual, modes: { ...atual.modes, [tipo]: modo } });
  const horarios = HORARIOS_DO_RESUMO.includes(atual.summaryTime) ? HORARIOS_DO_RESUMO : [...HORARIOS_DO_RESUMO, atual.summaryTime].sort();

  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby="avisar-titulo">
      <h2 id="avisar-titulo" className={s.tituloDoCartao}>
        O que avisar
      </h2>
      {TIPOS_DE_ALERTA.map((t) => (
        <div key={t.chave} className={s.tipo}>
          <p className={s.textos}>
            <span className={s.rotulo}>{t.rotulo}</span>
            <span className={s.detalhe}>{t.descricao}</span>
          </p>
          <AlternadorSegmentado
            legenda={t.rotulo}
            descricao={t.descricao}
            ocultarLegenda
            compacto
            opcoes={t.chave === "ajuda" ? MODOS.filter((m) => m.valor !== "so_resumo") : MODOS}
            valor={atual.modes[t.chave]}
            onMudar={(modo) => mudarModo(t.chave, modo)}
          />
        </div>
      ))}
      <div className={s.horario}>
        <Selecao rotulo="Resumo às" value={atual.summaryTime} onChange={(e) => gravar({ ...atual, summaryTime: e.currentTarget.value })}>
          {horarios.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </Selecao>
      </div>
      <p className={s.detalhe}>Pedidos de ajuda sempre chegam na hora.</p>
      <p role="status" className={s.aviso}>
        {aviso}
      </p>
    </section>
  );
}
