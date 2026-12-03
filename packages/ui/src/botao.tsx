import type { ButtonHTMLAttributes } from "react";
import { Giro } from "./carregando";
import c from "./comum.module.css";
import { cx } from "./cx";
import s from "./botao.module.css";

export type EstiloBotao = "primario" | "suave" | "fantasma" | "neutro";
export type TamanhoBotao = "mini" | "padrao" | "grande";

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  estilo?: EstiloBotao;
  tamanho?: TamanhoBotao;
  /** Mantém o foco e o rótulo, mostra o giro e ignora cliques. */
  carregando?: boolean;
}

/** O raio e a fonte seguem o `data-modo` mais próximo. Desabilitado: deixe o motivo por perto. */
export function Botao({
  estilo = "primario",
  tamanho = "padrao",
  carregando = false,
  type = "button",
  className,
  onClick,
  children,
  ...props
}: BotaoProps) {
  return (
    <button
      {...props}
      type={type}
      className={cx(s.botao, s[estilo], s[tamanho], c.foco, className)}
      aria-disabled={carregando || undefined}
      aria-busy={carregando || undefined}
      onClick={carregando ? undefined : onClick}
    >
      {carregando && <Giro />}
      {children}
    </button>
  );
}
