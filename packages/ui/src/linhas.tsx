import { useId } from "react";
import { Botao } from "./botao";
import { AlternadorSegmentado } from "./campos";
import { Nivel } from "./cartao-de-tarefa";
import { Icone } from "./icone";
import {
  AUTONOMIAS,
  type ItemDaLinhaDoTempoProps,
  type LinhaDeAprovacaoProps,
  type LinhaDeMissaoProps,
  type LinhaDeTarefaProps,
} from "./rotina";
import { Carimbo, corDaHabilidade, SeloDeAjuda, SeloStatus } from "./selos";
import s from "./linhas.module.css";

/** Figma: Item da linha do tempo (Meu dia do Ateliê). Feito ganha o carimbo Concluído. */
export function ItemDaLinhaDoTempo({ titulo, icone, habilidade, detalhe, status }: ItemDaLinhaDoTempoProps) {
  return (
    <div className={s.item} style={corDaHabilidade(habilidade)}>
      <span className={s.faixa} />
      <Icone nome={icone} tamanho={54} />
      <div className={s.texto}>
        <p className={s.nome}>{titulo}</p>
        <p className={s.legenda}>{detalhe}</p>
        <SeloStatus status={status} />
      </div>
      {status === "feita" && (
        <span className={s.carimboTorto}>
          <Carimbo tipo="concluido" />
        </span>
      )}
    </div>
  );
}

/** Figma: Linha de missão (Laboratório): horário, missão, nível e a ação (Iniciar, Concluída ou Enviada). */
export function LinhaDeMissao({ horario, titulo, icone, habilidade, detalhe, nivel, acao, onIniciar }: LinhaDeMissaoProps) {
  return (
    <div className={s.missao} style={corDaHabilidade(habilidade)}>
      <span className={s.faixaReta} />
      <span className={s.horario}>{horario}</span>
      <Icone nome={icone} tamanho={42} />
      <div className={s.texto}>
        <p className={s.rotulo}>{titulo}</p>
        <p className={s.legenda}>{detalhe}</p>
      </div>
      <Nivel nivel={nivel} />
      <div className={s.acao}>
        {acao === "iniciar" && (
          <Botao estilo="suave" tamanho="mini" onClick={onIniciar}>
            Iniciar
          </Botao>
        )}
        {acao === "concluida" && <Carimbo tipo="concluido" />}
        {acao === "enviada" && <SeloStatus status="aguardando" texto="Enviada" />}
      </div>
    </div>
  );
}

/** Figma: Linha de tarefa (pais). Ações como Confirmar, Adiar e Hoje não vêm em `acoes` (botões Mini). */
export function LinhaDeTarefa({ titulo, icone, detalhe, status, textoDoStatus, acoes }: LinhaDeTarefaProps) {
  return (
    <div className={s.linha}>
      <Icone nome={icone} tamanho={42} />
      <div className={s.texto}>
        <p className={s.nomePais}>{titulo}</p>
        <p className={s.legenda}>{detalhe}</p>
      </div>
      <div className={s.acoes}>
        <SeloStatus status={status} texto={textoDoStatus} />
        {acoes}
      </div>
    </div>
  );
}

/**
 * Figma: Linha de aprovação (fila de confirmação). A caixa marca a linha para aprovar em lote; a
 * autonomia escolhida vai junto com o Aprovar. Os botões são descritos pela tarefa, porque a fila os repete.
 */
export function LinhaDeAprovacao({
  titulo,
  icone,
  detalhe,
  autonomia,
  onAutonomia,
  pediuAjuda,
  selecionada,
  onSelecionar,
  onRevisar,
  onAprovar,
  acao,
}: LinhaDeAprovacaoProps) {
  const id = useId();
  return (
    <div className={s.aprovacao}>
      <div className={s.gradeDaAprovacao}>
        <input
          type="checkbox"
          className={s.caixa}
          checked={selecionada}
          onChange={(e) => onSelecionar(e.target.checked)}
          aria-label={`Selecionar ${titulo}`}
        />
        <Icone nome={icone} tamanho={42} className={s.iconeDaAprovacao} />
        <div className={s.textoDaAprovacao}>
          <div className={s.nomeComSelo}>
            <p id={id} className={s.nomePais}>
              {titulo}
            </p>
            {pediuAjuda && <SeloDeAjuda />}
          </div>
          <p className={s.legenda}>{detalhe}</p>
        </div>
        <div className={s.autonomia}>
          <AlternadorSegmentado legenda={`Como foi feita: ${titulo}`} ocultarLegenda compacto opcoes={AUTONOMIAS} valor={autonomia} onMudar={onAutonomia} />
        </div>
        <div className={s.acoesDaAprovacao}>
          {onRevisar && (
            <Botao estilo="fantasma" tamanho="mini" carregando={acao === "revisando"} disabled={acao === "aprovando"} onClick={onRevisar} aria-describedby={id}>
              {acao === "revisando" ? "Devolvendo…" : "Revisar juntos"}
            </Botao>
          )}
          <Botao
            tamanho="mini"
            icone={<Icone nome="check" />}
            carregando={acao === "aprovando"}
            disabled={acao === "revisando"}
            // Aprovada, a linha sai e a de baixo sobe: o segundo clique de um duplo cairia nela
            onClick={(e) => e.detail < 2 && onAprovar()}
            aria-describedby={id}
          >
            {acao === "aprovando" ? "Aprovando…" : "Aprovar"}
          </Botao>
        </div>
      </div>
    </div>
  );
}
