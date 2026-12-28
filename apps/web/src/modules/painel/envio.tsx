"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { Botao, Dialogo, Opcao, type BotaoProps } from "@taskbot/ui";
import { adiarTarefa, hojeNao } from "./acoes";
import s from "./painel.module.css";

export function BotaoDeEnvio({ pendente, alvo, children, ...props }: Omit<BotaoProps, "children"> & { pendente: string; alvo?: string; children: string }) {
  const { pending } = useFormStatus();
  const texto = pending ? pendente : children;
  return (
    <Botao {...props} type="submit" carregando={pending} aria-label={alvo ? `${texto}: ${alvo}` : undefined}>
      {texto}
    </Botao>
  );
}

export interface AdiarProps {
  titulo: string;
  tarefa: string;
  data: string;
  crianca: string;
  opcoes: { valor: string; rotulo: string }[];
}

export function AdiarTarefa({ titulo, tarefa, data, crianca, opcoes }: AdiarProps) {
  const [aberto, setAberto] = useState(false);
  const ocultos = (
    <>
      <input type="hidden" name="tarefa" value={tarefa} />
      <input type="hidden" name="data" value={data} />
      <input type="hidden" name="crianca" value={crianca} />
    </>
  );
  const cancelar = (
    <Botao estilo="fantasma" onClick={() => setAberto(false)}>
      Cancelar
    </Botao>
  );
  return (
    <>
      <Botao estilo="fantasma" tamanho="mini" aria-label={`Adiar: ${titulo}`} aria-haspopup="dialog" onClick={() => setAberto(true)}>
        Adiar
      </Botao>
      <Dialogo aberto={aberto} onFechar={() => setAberto(false)} titulo={`Adiar “${titulo}”`}>
        {opcoes.length > 0 ? (
          <form action={adiarTarefa} className={s.formularioDoDialogo}>
            {ocultos}
            <fieldset className={s.dias}>
              <legend>Para qual dia?</legend>
              <p className={s.explicacao}>Só aparecem os dias em que essa tarefa ainda não acontece.</p>
              {opcoes.map((o, i) => (
                <Opcao key={o.valor} name="para" value={o.valor} rotulo={o.rotulo} defaultChecked={i === 0} required />
              ))}
            </fieldset>
            <div className={s.acoesDoDialogo}>
              {cancelar}
              <BotaoDeEnvio pendente="Adiando…">Adiar</BotaoDeEnvio>
            </div>
          </form>
        ) : (
          <form action={hojeNao} className={s.formularioDoDialogo}>
            {ocultos}
            <p className={s.explicacao}>
              Essa tarefa acontece em todos os próximos dias, então não sobra um dia livre para ela. Que tal “Hoje não”? A de amanhã continua
              normal.
            </p>
            <div className={s.acoesDoDialogo}>
              {cancelar}
              <BotaoDeEnvio pendente="Salvando…">Hoje não</BotaoDeEnvio>
            </div>
          </form>
        )}
      </Dialogo>
    </>
  );
}
