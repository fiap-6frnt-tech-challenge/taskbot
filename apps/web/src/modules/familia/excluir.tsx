"use client";

import { useId, useState, type ReactNode } from "react";
import { Botao, CampoTexto, Dialogo } from "@taskbot/ui";
import { excluirFamilia, type Resposta } from "./acoes";
import { FormularioDoDialogo } from "./formulario-do-dialogo";
import s from "./familia.module.css";

interface ConfirmarExclusaoProps {
  titulo: string;
  /** O que some, em frases curtas. */
  children: ReactNode;
  /** O nome que a pessoa escreve para confirmar. */
  nome: string;
  botao: string;
  aberto: boolean;
  onFechar: () => void;
  excluir: (confirmacao: string) => Promise<Resposta>;
  onExcluido?: () => void;
}

/** Exclusão sem volta: explica o que some e pede o nome escrito. Quem confere o nome é o servidor. */
export function ConfirmarExclusao({ titulo, children, nome, botao, aberto, onFechar, excluir, onExcluido }: ConfirmarExclusaoProps) {
  const id = useId();
  const [enviando, setEnviando] = useState(false);
  return (
    <Dialogo
      aberto={aberto}
      onFechar={onFechar}
      titulo={titulo}
      acoes={
        <>
          <Botao estilo="neutro" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" form={id} carregando={enviando}>
            {enviando ? "Excluindo…" : botao}
          </Botao>
        </>
      }
    >
      {aberto && (
        <FormularioDoDialogo id={id} onEnviando={setEnviando} enviar={(form) => excluir(String(form.get("confirmacao") ?? ""))} onSalvo={() => onExcluido?.()}>
          {(resposta) => (
            <>
              {children}
              <CampoTexto rotulo={`Para confirmar, escreva “${nome}”`} name="confirmacao" autoComplete="off" erro={resposta.confirmacao} />
            </>
          )}
        </FormularioDoDialogo>
      )}
    </Dialogo>
  );
}

export function ExcluirFamilia({ nome, outros }: { nome: string; outros: string[] }) {
  const [aberto, setAberto] = useState(false);
  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby="excluir-titulo">
      <h2 id="excluir-titulo" className={s.tituloDoCartao}>
        Excluir a família
      </h2>
      <p className={s.explicacao}>Apaga os perfis das crianças, a rotina, o histórico e as contas dos responsáveis. Não dá para desfazer.</p>
      <Botao estilo="fantasma" className={s.inicio} onClick={() => setAberto(true)}>
        Excluir família
      </Botao>
      <ConfirmarExclusao titulo="Excluir a família?" nome={nome} botao="Excluir família" aberto={aberto} onFechar={() => setAberto(false)} excluir={excluirFamilia}>
        <p className={s.explicacao}>
          Somem agora, para sempre: os perfis das crianças, tarefas, agenda, peças, conquistas, trocas e o histórico.{" "}
          {outros.length > 0
            ? `A sua conta e a de ${new Intl.ListFormat("pt-BR").format(outros)} também são apagadas.`
            : "A sua conta também é apagada."}
        </p>
      </ConfirmarExclusao>
    </section>
  );
}
