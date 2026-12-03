"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Botao } from "./botao";
import { cx } from "./cx";
import s from "./aviso.module.css";

export type TipoAviso = "sucesso" | "informacao" | "enviado" | "ajuda" | "erro";

const ICONES: Record<TipoAviso, string> = { sucesso: "✓", informacao: "i", enviado: "↑", ajuda: "✋\uFE0E", erro: "!" };

export interface AvisoProps {
  tipo?: TipoAviso;
  children: ReactNode;
  onFechar: () => void;
  /** ms; o de erro só sai quando alguém fecha. */
  duracao?: number;
}

/** Toast: some em 5 s e pausa com o mouse ou o foco em cima. */
export function Aviso({ tipo = "informacao", children, onFechar, duracao = 5000 }: AvisoProps) {
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    if (tipo === "erro" || pausado) return;
    const timer = setTimeout(onFechar, duracao);
    return () => clearTimeout(timer);
  }, [tipo, pausado, duracao, onFechar]);

  return (
    <div
      role="status"
      className={cx(s.aviso, s[tipo])}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <span aria-hidden="true" className={s.icone}>
        {ICONES[tipo]}
      </span>
      <div className={s.texto}>{children}</div>
      <Botao estilo="fantasma" tamanho="mini" onClick={onFechar} aria-label="Fechar aviso">
        ✕
      </Botao>
    </div>
  );
}
