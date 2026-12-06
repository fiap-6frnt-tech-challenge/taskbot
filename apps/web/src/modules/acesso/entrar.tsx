"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao, CampoTexto } from "@taskbot/ui";
import { entrar } from "./acoes";
import type { EstadoDoFormulario } from "./formularios";
import s from "./acesso.module.css";

/**
 * Entrar com e-mail e senha. Funciona sem JavaScript (Server Action).
 * A recuperação de senha é P2 (S1-09): o link fica de fora.
 */
export function TelaEntrar({ voltar, demo }: { voltar?: string; demo: boolean }) {
  const [estado, acao, enviando] = useActionState<EstadoDoFormulario, FormData>(entrar, {});
  return (
    <main className={s.tela}>
      <h1>Entrar</h1>
      {demo && <p className="selo-demo">Modo demonstração: qualquer e-mail e senha entram como Ana, da Família Souza.</p>}
      <form action={acao} className={s.formulario} aria-busy={enviando || undefined} noValidate>
        {voltar && <input type="hidden" name="voltar" value={voltar} />}
        <CampoTexto
          rotulo="E-mail"
          name="email"
          type="email"
          autoComplete="email"
          required
          defaultValue={estado.valores?.email}
          erro={estado.erros?.email}
        />
        <CampoTexto rotulo="Senha" name="senha" type="password" autoComplete="current-password" required erro={estado.erros?.senha} />
        {estado.erro && (
          <p role="alert" className={s.erro}>
            {estado.erro}
          </p>
        )}
        <Botao type="submit" carregando={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </Botao>
      </form>
      <p className={s.rodape}>
        Ainda não tem conta? <Link href="/criar-conta">Criar conta</Link>
      </p>
    </main>
  );
}
