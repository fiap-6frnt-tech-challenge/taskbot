"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao, CampoTexto, classesDoBotao } from "@taskbot/ui";
import { entrar } from "./acoes";
import { Apresentacao, TextoDeApresentacao } from "./apresentacao";
import { codigoNoEndereco } from "./convite";
import type { EstadoDoFormulario } from "./formularios";
import s from "./acesso.module.css";

/**
 * Entrar com e-mail e senha. Funciona sem JavaScript (Server Action).
 * "Esqueci minha senha" fica escondido: a recuperação é P2 (precisa de SMTP próprio).
 */
export function TelaEntrar({ voltar, demo, excluida }: { voltar?: string; demo: boolean; excluida?: boolean }) {
  const [estado, acao, enviando] = useActionState<EstadoDoFormulario, FormData>(entrar, {});
  const convite = codigoNoEndereco(voltar);
  return (
    <div className={s.tela}>
      <Apresentacao chamada="Cada tarefa feita com autonomia vira uma peça do seu robô.">
        <TextoDeApresentacao />
      </Apresentacao>
      <main className={s.lado}>
        <div className={s.cartao}>
          <h1>Entrar como responsável</h1>
          {demo && <p className="selo-demo">Modo demonstração: qualquer e-mail e senha entram como Ana, da Família Souza.</p>}
          {excluida && <p role="status">A família e as contas foram excluídas.</p>}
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
            <Botao type="submit" tamanho="grande" carregando={enviando} className={s.largo}>
              {enviando ? "Entrando…" : "Entrar"}
            </Botao>
          </form>
          <p className={s.legenda}>
            O cadastro e o primeiro acesso das crianças são feitos por um responsável. Depois, cada criança entra pelo próprio perfil neste
            aparelho.
          </p>
          <Link href={convite ? `/criar-conta?convite=${convite}` : "/criar-conta"} className={`${classesDoBotao("fantasma")} ${s.largo}`}>
            {convite ? "Criar conta e aceitar o convite" : "Criar conta da família"}
          </Link>
          <Link href="/privacidade" className={s.link}>
            Política de privacidade
          </Link>
        </div>
      </main>
    </div>
  );
}
