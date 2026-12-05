import { cx } from "./cx";
import s from "./carregando.module.css";

/** Giro decorativo, usado também no botão. */
export function Giro({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cx(s.giro, className)} />;
}

/** "Carregando…" só aparece depois de 1 s, para não piscar em respostas rápidas. */
function TextoAtrasado() {
  return <span className={s.atrasado}>Carregando…</span>;
}

/** Indicador para ações e trechos pequenos. */
export function Indicador() {
  return (
    <span role="status" className={s.indicador}>
      <Giro />
      <TextoAtrasado />
    </span>
  );
}

export type VarianteEsqueleto = "lista" | "cartao";

/** Esqueleto na cor do trilho. No baixo estímulo, não brilha. */
export function Esqueleto({ variante = "lista", linhas = 3 }: { variante?: VarianteEsqueleto; linhas?: number }) {
  return (
    <div role="status" className={s.esqueleto}>
      {variante === "cartao" ? (
        <div aria-hidden="true" className={s.cartao}>
          <span className={cx(s.bloco, s.icone)} />
          <span className={cx(s.bloco, s.titulo)} />
          <span className={cx(s.bloco, s.linha)} />
          <span className={cx(s.bloco, s.botaoFalso)} />
        </div>
      ) : (
        Array.from({ length: linhas }, (_, i) => (
          <div key={i} aria-hidden="true" className={s.item}>
            <span className={cx(s.bloco, s.avatar)} />
            <span className={cx(s.bloco, s.linha)} />
          </div>
        ))
      )}
      <TextoAtrasado />
    </div>
  );
}
