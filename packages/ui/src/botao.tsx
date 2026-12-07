import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Giro } from "./carregando";
import { cx } from "./cx";
import s from "./botao.module.css";

export type EstiloBotao = "primario" | "suave" | "fantasma" | "neutro";
export type TamanhoBotao = "mini" | "padrao" | "grande";

export interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  estilo?: EstiloBotao;
  tamanho?: TamanhoBotao;
  /** Ícone antes do rótulo (ex.: `<Icone nome="check" />`). */
  icone?: ReactNode;
  /** Troca o ícone pelo giro, mantém o foco e ignora cliques. Use o verbo no gerúndio ("Salvando…"). */
  carregando?: boolean;
}

/** O visual do botão para um link que navega (ex.: `<Link className={classesDoBotao("neutro")}>Editar</Link>`). */
export function classesDoBotao(estilo: EstiloBotao = "primario", tamanho: TamanhoBotao = "padrao") {
  return cx(s.botao, s[estilo], s[tamanho]);
}

/** Fonte, raio e degrau seguem o `data-modo` mais próximo. Desabilitado: deixe o motivo por perto. */
export function Botao({
  estilo = "primario",
  tamanho = "padrao",
  icone,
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
      className={cx(classesDoBotao(estilo, tamanho), className)}
      aria-disabled={carregando || undefined}
      aria-busy={carregando || undefined}
      onClick={carregando ? undefined : onClick}
    >
      {carregando ? <Giro className={s.giro} /> : icone}
      {children}
    </button>
  );
}
