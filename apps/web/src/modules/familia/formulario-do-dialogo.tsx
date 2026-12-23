"use client";

import { startTransition, useEffect, useRef, useState, type ReactNode } from "react";
import type { Resposta } from "./acoes";
import s from "./familia.module.css";

export function useFocoNoErro(resposta: Resposta) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [resposta]);
  return ref;
}

export function FormularioDoDialogo({
  id,
  enviar,
  onEnviando,
  onSalvo,
  children,
}: {
  id: string;
  enviar: (form: FormData) => Promise<Resposta>;
  onEnviando: (enviando: boolean) => void;
  onSalvo: () => void;
  children: (resposta: Resposta) => ReactNode;
}) {
  const [resposta, setResposta] = useState<Resposta>({});
  const formulario = useFocoNoErro(resposta);

  async function salvar(form: FormData) {
    onEnviando(true);
    const r = await enviar(form);
    onEnviando(false);
    if (r.erro || r.erros || r.confirmacao) setResposta(r);
    else onSalvo();
  }

  return (
    <form
      id={id}
      ref={formulario}
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        startTransition(() => salvar(form));
      }}
      className={s.formulario}
      noValidate
    >
      {children(resposta)}
      {resposta.erro && (
        <p role="alert" className={s.falha}>
          {resposta.erro}
        </p>
      )}
    </form>
  );
}
