import type { ReactNode } from "react";
import { Botao } from "./botao";
import { cx } from "./cx";
import { Icone, type NomeIcone } from "./icone";
import s from "./estado-da-tela.module.css";

export type TipoEstado = "vazio" | "sem_itens" | "erro" | "sem_conexao";

const PADRAO: Record<TipoEstado, { icone: NomeIcone; titulo: string; texto?: string }> = {
  vazio: { icone: "check", titulo: "Tudo em dia" },
  sem_itens: { icone: "ferramentas", titulo: "Nada por aqui ainda" },
  erro: { icone: "duvida", titulo: "Não conseguimos carregar", texto: "Pode ser a conexão. Nada do que você fez se perdeu." },
  sem_conexao: { icone: "duvida", titulo: "Estamos sem internet", texto: "Pode continuar a tarefa. Quando a internet voltar, Faísca envia tudo." },
};

export interface EstadoDaTelaProps {
  tipo: TipoEstado;
  titulo?: string;
  /** Diz o que aconteceu e qual é o próximo passo, sem culpar ninguém. */
  texto?: ReactNode;
  /** Mascote nas telas da criança (`<Mascote expressao="comemora" />`). Sem ela, vale o ícone em círculo da área dos pais. */
  ilustracao?: ReactNode;
  /** No erro, mostra "Tentar de novo" (botão fantasma). */
  onTentarDeNovo?: () => void;
  /** Ação própria, em geral um `Botao` primário. */
  acao?: ReactNode;
}

/** Vazio, sem itens, erro ao carregar e sem conexão, num cartão centralizado. */
export function EstadoDaTela({ tipo, titulo, texto, ilustracao, onTentarDeNovo, acao }: EstadoDaTelaProps) {
  const padrao = PADRAO[tipo];
  return (
    <section className={s.estado} role={tipo === "erro" ? "alert" : undefined}>
      {ilustracao ?? (
        <span className={cx(s.circulo, tipo === "erro" && s.circuloErro)}>
          <Icone nome={padrao.icone} tamanho={44} />
        </span>
      )}
      <h2 className={s.titulo}>{titulo ?? padrao.titulo}</h2>
      {(texto ?? padrao.texto) && <p className={s.texto}>{texto ?? padrao.texto}</p>}
      {tipo === "erro" && onTentarDeNovo && (
        <Botao estilo="fantasma" onClick={onTentarDeNovo}>
          Tentar de novo
        </Botao>
      )}
      {acao}
    </section>
  );
}
