import { cx } from "./cx";
import s from "./carregando.module.css";

/** Arco que gira sobre o trilho (1 volta a cada 0,9 s). Parado no baixo estímulo. */
export function Giro({ cor = "atual", className }: { cor?: "atual" | "marca"; className?: string }) {
  return <span aria-hidden="true" className={cx(s.giro, cor === "marca" && s.giroMarca, className)} />;
}

/** "Carregando…" com o indicador, numa pílula. */
export function Indicador() {
  return (
    <span role="status" className={s.indicador}>
      <Giro cor="marca" />
      Carregando…
    </span>
  );
}

export type VarianteEsqueleto = "lista" | "cartao";

const LARGURAS = ["49%", "57%", "65%"];

/** Esqueleto com a forma do conteúdo, na cor do trilho. Passou de 1 s, aparece o indicador. */
export function Esqueleto({ variante = "lista", linhas = 3 }: { variante?: VarianteEsqueleto; linhas?: number }) {
  return (
    <div className={s.esqueleto}>
      {variante === "cartao" ? (
        <div aria-hidden="true" className={s.cartao}>
          <span className={cx(s.bloco, s.pilula)} />
          <div className={s.cartaoTopo}>
            <span className={cx(s.bloco, s.figura)} />
            <div className={s.textos}>
              <span className={cx(s.bloco, s.titulo)} />
              <span className={cx(s.bloco, s.subtitulo)} />
            </div>
          </div>
          <span className={cx(s.bloco, s.progresso)} />
          <span className={cx(s.bloco, s.botaoFalso)} />
        </div>
      ) : (
        <div aria-hidden="true" className={s.lista}>
          {Array.from({ length: linhas }, (_, i) => (
            <div key={i} className={s.item}>
              <span className={cx(s.bloco, s.quadrado)} />
              <div className={s.textos}>
                <span className={cx(s.bloco, s.linha)} style={{ width: LARGURAS[i % LARGURAS.length] }} />
                <span className={cx(s.bloco, s.linhaCurta)} />
              </div>
            </div>
          ))}
        </div>
      )}
      <div className={s.atrasado}>
        <Indicador />
      </div>
    </div>
  );
}
