"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import s from "./dialogo.module.css";

export interface DialogoProps {
  aberto: boolean;
  /** Esc, `form method="dialog"` ou fechar por código. */
  onFechar: () => void;
  titulo: string;
  /** Linha pequena em maiúsculas acima do título (ex.: "Nova patente!"). */
  sobrelinha?: string;
  /** Mascote no Ateliê e no Laboratório (`<Mascote expressao="…" />`); a área dos pais não usa. */
  ilustracao?: ReactNode;
  children?: ReactNode;
  /**
   * Botões. Pais: secundária e depois a principal (ficam à direita). Ateliê (no centro) e
   * Laboratório (à esquerda): principal primeiro. No celular, empilhados com a principal em cima.
   */
  acoes?: ReactNode;
}

/**
 * `<dialog>` modal nativo: prende o foco, fecha com Esc e devolve o foco a quem abriu.
 * O visual segue o `data-modo`: Ateliê centralizado e arredondado; Laboratório e pais alinhados à esquerda.
 */
export function Dialogo({ aberto, onFechar, titulo, sobrelinha, ilustracao, children, acoes }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog ref={ref} aria-labelledby={tituloId} onClose={onFechar} className={s.dialogo}>
      {ilustracao && <div className={s.ilustracao}>{ilustracao}</div>}
      {sobrelinha && <p className={s.sobrelinha}>{sobrelinha}</p>}
      <h2 id={tituloId} className={s.titulo}>
        {titulo}
      </h2>
      {children && <div className={s.corpo}>{children}</div>}
      {acoes && <div className={s.acoes}>{acoes}</div>}
    </dialog>
  );
}
