"use client";

import { useState } from "react";
import { Botao, Dialogo } from "@taskbot/ui";
import { restaurarExemplo } from "./acoes";
import { FormularioDoDialogo } from "./formulario-do-dialogo";
import s from "./familia.module.css";

const lista = new Intl.ListFormat("pt-BR");

/** Só aparece na família que começou pelo exemplo. */
export function DadosDeExemplo({ nomes, avisar }: { nomes: string[]; avisar: (texto: string) => void }) {
  const [aberto, setAberto] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const fechar = () => setAberto(false);
  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby="exemplo-titulo">
      <h2 id="exemplo-titulo" className={s.tituloDoCartao}>
        Dados de exemplo
      </h2>
      <p className={s.explicacao}>Lia e Theo são perfis de exemplo, com o PIN 1234. Restaurar devolve os dois ao começo, com as duas últimas semanas de rotina.</p>
      <Botao estilo="fantasma" className={s.inicio} onClick={() => setAberto(true)}>
        Restaurar dados de exemplo
      </Botao>
      <Dialogo
        aberto={aberto}
        onFechar={fechar}
        titulo="Restaurar os dados de exemplo?"
        acoes={
          <>
            <Botao estilo="neutro" onClick={fechar}>
              Cancelar
            </Botao>
            <Botao type="submit" form="form-exemplo" carregando={enviando}>
              {enviando ? "Restaurando…" : "Restaurar"}
            </Botao>
          </>
        }
      >
        {aberto && (
          <FormularioDoDialogo
            id="form-exemplo"
            onEnviando={setEnviando}
            enviar={restaurarExemplo}
            onSalvo={() => {
              fechar();
              avisar("Lia e Theo voltaram ao começo.");
            }}
          >
            {() => (
              <p className={s.explicacao}>
                {nomes.length > 0 && `Tudo o que foi feito com ${lista.format(nomes)} some, e quem estiver com o perfil aberto sai. `}
                As recompensas de exemplo voltam ao valor original. As outras crianças e recompensas não mudam.
              </p>
            )}
          </FormularioDoDialogo>
        )}
      </Dialogo>
    </section>
  );
}
