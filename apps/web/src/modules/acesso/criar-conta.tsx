"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao, CaixaDeSelecao, CampoTexto } from "@taskbot/ui";
import { criarConta } from "./acoes";
import { Apresentacao, Etapas, Vantagens } from "./apresentacao";
import { enderecoDoConvite } from "./convite";
import { SENHA_MINIMA, TEXTO_DO_CONSENTIMENTO, type EstadoDoFormulario } from "./formularios";
import s from "./acesso.module.css";

const VANTAGENS = [
  { icone: "check", texto: "Uma conta por responsável, com as mesmas permissões" },
  { icone: "familia", texto: "Convide o segundo responsável por e-mail" },
  { icone: "cadeado", texto: "Dados das crianças ficam só na família (LGPD)" },
] as const;

/** Criar conta, a 1ª etapa do cadastro (Conta → Família → Pronto). Com convite, a conta já entra na família. */
export function TelaCriarConta({ demo, convite }: { demo: boolean; convite?: string }) {
  const [estado, acao, enviando] = useActionState<EstadoDoFormulario, FormData>(criarConta, {});
  const erroDoConsentimento = estado.erros?.consentimento;
  return (
    <div className={s.tela}>
      <Apresentacao
        chamada={convite ? "Você recebeu um convite para acompanhar uma família." : "Comece pela sua conta. As crianças entram depois, com perfil e PIN."}
      >
        <Vantagens itens={[...VANTAGENS]} />
      </Apresentacao>
      <main className={s.lado}>
        <div className={s.cartao}>
          {!convite && <Etapas atual={1} />}
          <h1>{convite ? "Criar conta e aceitar o convite" : "Criar conta da família"}</h1>
          {convite && <p className={s.aviso}>Use o e-mail que recebeu o convite {convite}. A conta entra direto na família.</p>}
          {demo && <p className="selo-demo">Modo demonstração: nenhuma conta é criada.</p>}
          {estado.aviso ? (
            <p role="status" className={s.aviso}>
              {estado.aviso}
            </p>
          ) : (
            <form action={acao} className={s.formulario} aria-busy={enviando || undefined} noValidate>
              {convite && <input type="hidden" name="convite" value={convite} />}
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
                {/* Outra aba, para não perder o que já foi digitado */}
                <a href="/privacidade" target="_blank" className={s.link}>
                  Ler a política de privacidade (abre em outra aba)
                </a>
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
              <Botao type="submit" tamanho="grande" carregando={enviando} className={s.largo}>
                {enviando ? "Criando a conta…" : convite ? "Criar conta e entrar na família" : "Continuar"}
              </Botao>
            </form>
          )}
          <p className={s.legenda}>
            Já tem conta?{" "}
            <Link href={convite ? `/entrar?voltar=${encodeURIComponent(enderecoDoConvite(convite))}` : "/entrar"} className={s.link}>
              Entrar
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
