import { useId } from "react";
import { Botao } from "./botao";
import { cx } from "./cx";
import { Icone, Mascote } from "./icone";
import { CARTAO_DE_TAREFA, tituloDoPasso, type CartaoDeTarefaProps, type NivelDaHabilidade } from "./rotina";
import { BarraDeEtapas, Carimbo, corDaHabilidade, EtiquetaHabilidade, SeloPeca, SeloStatus } from "./selos";
import s from "./cartao-de-tarefa.module.css";

/**
 * Figma: Cartão de tarefa. Ateliê: cartão grande, passo atual, botão grande e o mascote com fala.
 * Laboratório: vidro, prazo, nível da habilidade e carimbo embaixo. O que muda de um para o outro
 * segue o `data-modo` mais próximo, como o Ícone; o mascote e a fala são enfeite (o selo diz o estado).
 */
export function CartaoDeTarefa({
  titulo,
  icone,
  habilidade,
  estado,
  feitas,
  total,
  passo,
  duracao,
  pecas,
  detalhe,
  nivel,
  onAcao,
  rotuloAcao,
  carregando,
  grande = false,
}: CartaoDeTarefaProps) {
  const id = useId();
  const textos = CARTAO_DE_TAREFA[estado];
  const legenda = textos.legenda ?? passo;
  return (
    <article aria-labelledby={id} className={cx(s.cartao, grande && s.grande)} style={corDaHabilidade(habilidade)}>
      <span className={s.faixa} />
      <div className={s.mascote} aria-hidden="true">
        <span className={s.soAtelie}>
          <span className={s.fala}>{textos.fala}</span>
        </span>
        <Mascote expressao={textos.mascote} tamanho={134} flutuar />
      </div>

      <EtiquetaHabilidade habilidade={habilidade} />

      <div className={s.principal}>
        <span className={s.soAtelie}>
          <Icone nome={icone} tamanho={grande ? 132 : 112} />
        </span>
        <span className={s.soLab}>
          <Icone nome={icone} tamanho={58} />
        </span>
        <div className={s.texto}>
          <h3 id={id} className={s.titulo}>
            {titulo}
          </h3>
          {detalhe && (
            <span className={s.soLab}>
              <span className={s.legenda}>{detalhe}</span>
            </span>
          )}
          <div className={s.meta}>
            <span className={s.soAtelie}>
              {duracao && (
                <span className={s.duracao}>
                  <span aria-hidden="true">⏱ </span>
                  {duracao}
                </span>
              )}
              <SeloPeca quantidade={pecas} />
            </span>
            <SeloStatus status={estado} />
            {nivel && (
              <span className={s.soLab}>
                <Nivel nivel={nivel} />
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Sem etapas (ex.: "Eu escolho"), não há passo nem barra; o carimbo fica, como no nativo */}
      <div className={s.soAtelie}>
        <div className={s.passo}>
          {total > 0 && (
            <div>
              <p className={s.tituloDoPasso}>{tituloDoPasso(feitas, total)}</p>
              {legenda && <p className={s.legenda}>{legenda}</p>}
            </div>
          )}
          {textos.carimbo && (
            <span className={s.carimboTorto}>
              <Carimbo tipo={textos.carimbo} />
            </span>
          )}
        </div>
      </div>

      {total > 0 && (
        <div className={s.barra}>
          <BarraDeEtapas feitas={feitas} total={total} habilidade={habilidade} />
        </div>
      )}

      {textos.carimbo && (
        <span className={s.soLab}>
          <Carimbo tipo={textos.carimbo} />
        </span>
      )}

      {textos.aviso && (
        <p className={s.aviso}>
          <span className={s.soAtelie}>{textos.aviso.atelie}</span>
          <span className={s.soLab}>{textos.aviso.laboratorio}</span>
        </p>
      )}

      {textos.acao && (
        <>
          <span className={s.soAtelie}>
            <Botao estilo={textos.acao.atelie.estilo} tamanho="grande" icone={<Icone nome="check" />} onClick={onAcao} carregando={carregando} className={s.largo}>
              {rotuloAcao ?? textos.acao.atelie.rotulo}
            </Botao>
          </span>
          <span className={s.soLab}>
            <Botao
              estilo={textos.acao.laboratorio.estilo}
              tamanho={grande ? "grande" : "padrao"}
              icone={<Icone nome="check" />}
              onClick={onAcao}
              carregando={carregando}
              className={cx(s.acaoLab, grande && s.largo)}
            >
              {rotuloAcao ?? textos.acao.laboratorio.rotulo}
            </Botao>
          </span>
        </>
      )}
    </article>
  );
}

/** "Estudos · Nv 2 · Beta" e a barrinha da habilidade (enfeite: o texto já diz o nível). */
export function Nivel({ nivel }: { nivel: NivelDaHabilidade }) {
  return (
    <span className={s.nivel}>
      <span className={s.legenda}>{nivel.texto}</span>
      <span className={s.trilho} aria-hidden="true">
        <span style={{ width: `${Math.round(Math.min(Math.max(nivel.progresso, 0), 1) * 100)}%` }} />
      </span>
    </span>
  );
}
