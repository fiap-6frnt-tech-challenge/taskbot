"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { Botao } from "@taskbot/ui";
import s from "./convite.module.css";

const semAssinatura = () => () => {};

/** O endereço só existe no navegador; no servidor o link sai sem a origem. */
function useLink(codigo: string) {
  const origem = useSyncExternalStore(semAssinatura, () => window.location.origin, () => "");
  return `${origem}/convite/${codigo}`;
}

const usePodeCompartilhar = () => useSyncExternalStore(semAssinatura, () => typeof navigator.share === "function", () => false);

export function LinkDoConvite({ codigo, email, children }: { codigo: string; email: string; children?: ReactNode }) {
  const link = useLink(codigo);
  const podeCompartilhar = usePodeCompartilhar();
  const [resultado, setResultado] = useState("");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(link);
      setResultado("Link copiado.");
    } catch {
      setResultado("Não deu para copiar por aqui. Selecione o link e copie.");
    }
  }

  async function compartilhar() {
    try {
      await navigator.share({ title: "Convite do TaskBot", text: `Convite para a nossa família no TaskBot. Use o e-mail ${email}.`, url: link });
    } catch {
      // Fechar a folha de compartilhamento também cai aqui
    }
  }

  return (
    <div className={s.convite}>
      <p className={s.link}>{link}</p>
      <div className={s.acoes}>
        <Botao estilo="suave" tamanho="mini" onClick={() => void copiar()} aria-label={`Copiar link do convite de ${email}`}>
          Copiar link
        </Botao>
        {podeCompartilhar && (
          <Botao estilo="fantasma" tamanho="mini" onClick={() => void compartilhar()} aria-label={`Compartilhar o convite de ${email}`}>
            Compartilhar
          </Botao>
        )}
        {children}
      </div>
      <p role="status" className={s.resultado}>
        {resultado}
      </p>
    </div>
  );
}
