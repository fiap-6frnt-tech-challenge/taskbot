"use client";

import { useActionState } from "react";
import { Botao, CampoTexto } from "@taskbot/ui";
import { criarFamilia, sair } from "./acoes";
import type { EstadoDoFormulario } from "./formularios";
import s from "./acesso.module.css";

/**
 * Criar família, a 2ª etapa do cadastro. Neste sprint cria só a família; crianças, PIN e convite
 * entram com os casos de uso do S2-08.
 */
export function TelaCriarFamilia({ pedirNome, demo }: { pedirNome: boolean; demo: boolean }) {
  const [estado, acao, enviando] = useActionState<EstadoDoFormulario, FormData>(criarFamilia, {});
  return (
    <main className={s.tela}>
      <h1>Criar família</h1>
      {demo && <p className="selo-demo">Modo demonstração: a família é sempre a Família Souza.</p>}
      <form action={acao} className={s.formulario} aria-busy={enviando || undefined} noValidate>
        {pedirNome && (
          <CampoTexto rotulo="Seu nome" name="nome" autoComplete="name" required maxLength={60} defaultValue={estado.valores?.nome} erro={estado.erros?.nome} />
        )}
        <CampoTexto
          rotulo="Nome da família"
          name="familia"
          required
          maxLength={60}
          defaultValue={estado.valores?.familia}
          erro={estado.erros?.familia}
        />
        {estado.erro && (
          <p role="alert" className={s.erro}>
            {estado.erro}
          </p>
        )}
        <Botao type="submit" carregando={enviando}>
          {enviando ? "Criando a família…" : "Criar família"}
        </Botao>
      </form>
      <form action={sair}>
        <Botao type="submit" estilo="fantasma" tamanho="mini">
          Sair e entrar com outra conta
        </Botao>
      </form>
    </main>
  );
}
