"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { cx } from "./cx";
import s from "./dialogo.module.css";

export type TipoDialogo = "confirmacao" | "ajuda" | "celebracao" | "manual";

const ICONES: Record<TipoDialogo, string> = { confirmacao: "?", ajuda: "✋\uFE0E", celebracao: "★", manual: "▤" };

export interface DialogoProps {
  aberto: boolean;
  /** Esc, `form method="dialog"` ou fechar por código. */
  onFechar: () => void;
  titulo: string;
  tipo?: TipoDialogo;
  children?: ReactNode;
  /** Botões; no celular, ficam empilhados. */
  acoes?: ReactNode;
}

/** `<dialog>` modal nativo: prende o foco, fecha com Esc e devolve o foco a quem abriu. */
export function Dialogo({ aberto, onFechar, titulo, tipo = "confirmacao", children, acoes }: DialogoProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const tituloId = useId();

  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (aberto && !dialogo.open) dialogo.showModal();
    if (!aberto && dialogo.open) dialogo.close();
  }, [aberto]);

  return (
    <dialog ref={ref} aria-labelledby={tituloId} onClose={onFechar} className={cx(s.dialogo, s[tipo])}>
      <span aria-hidden="true" className={s.icone}>
        {ICONES[tipo]}
      </span>
      <h2 id={tituloId} className={s.titulo}>
        {titulo}
      </h2>
      {children && <div className={s.corpo}>{children}</div>}
      {acoes && <div className={s.acoes}>{acoes}</div>}
    </dialog>
  );
}
