import type { ReactNode } from "react";
import { Botao } from "./botao";
import { cx } from "./cx";
import s from "./estado-da-tela.module.css";

export type TipoEstado = "vazio" | "sem_itens" | "erro" | "sem_conexao";

const PADRAO: Record<TipoEstado, { simbolo: string; titulo: string }> = {
  vazio: { simbolo: "☀", titulo: "Nada por aqui ainda" },
  sem_itens: { simbolo: "○", titulo: "Nenhum item encontrado" },
  erro: { simbolo: "!", titulo: "Não foi possível carregar" },
  sem_conexao: { simbolo: "⌁", titulo: "Sem conexão" },
};

export interface EstadoDaTelaProps {
  tipo: TipoEstado;
  titulo?: string;
  /** Diz o que aconteceu e qual é o próximo passo, sem culpar ninguém. */
  texto?: ReactNode;
  /** No erro, mostra "Tentar de novo". */
  onTentarDeNovo?: () => void;
  /** Ação própria (ex.: "Criar tarefa"). */
  acao?: ReactNode;
}

/** Vazio, sem itens, erro ao carregar e sem conexão. A ilustração e o raio seguem o `data-modo`. */
export function EstadoDaTela({ tipo, titulo, texto, onTentarDeNovo, acao }: EstadoDaTelaProps) {
  const padrao = PADRAO[tipo];
  return (
    <section className={cx(s.estado, s[tipo])} role={tipo === "erro" ? "alert" : undefined}>
      <span aria-hidden="true" className={s.simbolo}>
        {padrao.simbolo}
      </span>
      <h2 className={s.titulo}>{titulo ?? padrao.titulo}</h2>
      {texto && <p className={s.texto}>{texto}</p>}
      {tipo === "erro" && onTentarDeNovo && <Botao onClick={onTentarDeNovo}>Tentar de novo</Botao>}
      {acao}
    </section>
  );
}
