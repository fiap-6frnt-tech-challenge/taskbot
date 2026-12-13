"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cx } from "./cx";
import { Icone, type NomeIcone } from "./icone";
import s from "./aviso.module.css";

export type TipoAviso = "sucesso" | "informacao" | "enviado" | "ajuda" | "erro";

const ICONES: Record<TipoAviso, NomeIcone> = { sucesso: "check", informacao: "sino", enviado: "peca", ajuda: "ajuda", erro: "duvida" };

export interface AvisoProps {
  tipo?: TipoAviso;
  children: ReactNode;
  onFechar: () => void;
  /** Ação curta, como `<Botao estilo="fantasma" tamanho="mini">Desfazer</Botao>`. */
  acao?: ReactNode;
  /** ms; o de erro só sai quando alguém fecha. */
  duracao?: number;
}

/** Toast: some em 5 s e pausa com o mouse ou o foco em cima. Coloque dentro de `AreaDeAvisos`. */
export function Aviso({ tipo = "informacao", children, onFechar, acao, duracao = 5000 }: AvisoProps) {
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    if (tipo === "erro" || pausado) return;
    const timer = setTimeout(onFechar, duracao);
    return () => clearTimeout(timer);
  }, [tipo, pausado, duracao, onFechar]);

  return (
    <div
      className={cx(s.aviso, s[tipo])}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      onFocus={() => setPausado(true)}
      onBlur={() => setPausado(false)}
    >
      <Icone nome={ICONES[tipo]} tamanho={32} />
      <div className={s.mensagem}>{children}</div>
      {acao}
      <button type="button" className={s.fechar} onClick={onFechar} aria-label="Fechar aviso">
        ✕
      </button>
    </div>
  );
}

/**
 * Canto inferior da tela (web): empilha os avisos. Deixe-a sempre montada, mesmo vazia: o leitor de tela só
 * anuncia o que entra numa região viva que já existia.
 */
export function AreaDeAvisos({ children }: { children?: ReactNode }) {
  return (
    <div aria-live="polite" className={s.area}>
      {children}
    </div>
  );
}
