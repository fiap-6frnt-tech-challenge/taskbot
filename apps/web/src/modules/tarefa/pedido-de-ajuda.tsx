"use client";

import { useState, useTransition } from "react";
import { AreaDeAvisos, Aviso, BotaoDeAjuda } from "@taskbot/ui";
import s from "./tarefa.module.css";

/** Botão fixo "Pedir ajuda" com o aviso de que o pedido chegou. `pedir` vem de quem usa (com ou sem tarefa). */
export function PedidoDeAjuda({ pedir }: { pedir: () => Promise<{ erro?: string }> }) {
  const [aviso, setAviso] = useState<{ tipo: "ajuda" | "erro"; texto: string } | null>(null);
  const [, iniciar] = useTransition();
  const enviar = () =>
    iniciar(async () => {
      const r = await pedir();
      setAviso(r.erro ? { tipo: "erro", texto: r.erro } : { tipo: "ajuda", texto: "Pedido de ajuda enviado. Um adulto foi avisado e já vem ajudar." });
    });
  return (
    <>
      <div className={s.ajuda}>
        <BotaoDeAjuda onPedirAjuda={enviar} />
      </div>
      <AreaDeAvisos>
        {aviso && (
          <Aviso tipo={aviso.tipo} onFechar={() => setAviso(null)}>
            {aviso.texto}
          </Aviso>
        )}
      </AreaDeAvisos>
    </>
  );
}
