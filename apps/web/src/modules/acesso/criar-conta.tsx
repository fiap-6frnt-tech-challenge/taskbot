"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao, CaixaDeSelecao, CampoTexto } from "@taskbot/ui";
import { criarConta } from "./acoes";
import { SENHA_MINIMA, TEXTO_DO_CONSENTIMENTO, type EstadoDoFormulario } from "./formularios";
import s from "./acesso.module.css";

/** Criar conta, a 1ª etapa do cadastro (Conta → Família → Pronto). A família vem na etapa seguinte. */
export function TelaCriarConta({ demo }: { demo: boolean }) {
  const [estado, acao, enviando] = useActionState<EstadoDoFormulario, FormData>(criarConta, {});
  const erroDoConsentimento = estado.erros?.consentimento;
  return (
    <main className={s.tela}>
      <h1>Criar conta da família</h1>
      {demo && <p className="selo-demo">Modo demonstração: nenhuma conta é criada.</p>}
      {estado.aviso ? (
        <p role="status" className={s.aviso}>
          {estado.aviso}
        </p>
      ) : (
        <form action={acao} className={s.formulario} aria-busy={enviando || undefined} noValidate>
          <CampoTexto rotulo="Seu nome" name="nome" autoComplete="name" required maxLength={60} defaultValue={estado.valores?.nome} erro={estado.erros?.nome} />
          <CampoTexto
            rotulo="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={estado.valores?.email}
            erro={estado.erros?.email}
          />
          <CampoTexto
            rotulo="Senha"
            name="senha"
            type="password"
            autoComplete="new-password"
            required
            dica={`Use ${SENHA_MINIMA} caracteres ou mais.`}
            erro={estado.erros?.senha}
          />
          <div>
            <CaixaDeSelecao
              rotulo={TEXTO_DO_CONSENTIMENTO}
              name="consentimento"
              value="sim"
              required
              defaultChecked={estado.valores?.consentimento === "sim"}
              aria-invalid={erroDoConsentimento ? true : undefined}
              aria-describedby={erroDoConsentimento ? "consentimento-erro" : undefined}
            />
            {erroDoConsentimento && (
              <p id="consentimento-erro" className={s.erro}>
                {erroDoConsentimento}
              </p>
            )}
          </div>
          {estado.erro && (
            <p role="alert" className={s.erro}>
              {estado.erro}
            </p>
          )}
          <Botao type="submit" carregando={enviando}>
            {enviando ? "Criando a conta…" : "Continuar"}
          </Botao>
        </form>
      )}
      <p className={s.rodape}>
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
    </main>
  );
}
