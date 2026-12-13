"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Botao, CampoTexto, classesDoBotao } from "@taskbot/ui";
import { aceitarConvite, sair } from "./acoes";
import { Apresentacao, TextoDeApresentacao } from "./apresentacao";
import { enderecoDoConvite, MENSAGENS_DO_CONVITE, type EstadoDoConvite, type MotivoDoConvite } from "./convite";
import s from "./acesso.module.css";

export interface TelaConviteProps {
  codigo: string;
  /** Sem conta (link com código impossível), só a mensagem aparece. */
  conta?: { nome: string; email: string; temFamilia: boolean };
  motivo?: MotivoDoConvite;
}

export function TelaConvite({ codigo, conta, motivo: motivoInicial }: TelaConviteProps) {
  const [estado, acao, enviando] = useActionState<EstadoDoConvite, FormData>(aceitarConvite, { motivo: motivoInicial });
  const { motivo } = estado;
  return (
    <div className={s.tela}>
      <Apresentacao chamada="Você recebeu um convite para acompanhar uma família.">
        <TextoDeApresentacao />
      </Apresentacao>
      <main className={s.lado}>
        <div className={s.cartao}>
          {motivo ? (
            <div role="alert" className={s.recado}>
              <h1>{MENSAGENS_DO_CONVITE[motivo].titulo}</h1>
              <p>{MENSAGENS_DO_CONVITE[motivo].texto}</p>
            </div>
          ) : (
            <>
              <h1>Aceitar o convite</h1>
              <p className={s.recado}>Você passa a acompanhar as crianças da família com as mesmas permissões de quem convidou.</p>
            </>
          )}
          {conta && <p className={s.legenda}>Você entrou como {conta.email}.</p>}
          {conta && (!motivo || motivo === "indisponivel") && (
            <form action={acao} className={s.formulario} aria-busy={enviando || undefined} noValidate>
              <input type="hidden" name="convite" value={codigo} />
              {!conta.nome && <CampoTexto rotulo="Seu nome" name="nome" autoComplete="name" required maxLength={60} erro={estado.erroNoNome} />}
              <Botao type="submit" tamanho="grande" carregando={enviando} className={s.largo}>
                {enviando ? "Entrando na família…" : motivo ? "Tentar de novo" : "Aceitar convite"}
              </Botao>
            </form>
          )}
          {conta?.temFamilia && (
            <Link href="/painel" className={`${classesDoBotao()} ${s.largo}`}>
              Ir para o painel
            </Link>
          )}
          {conta && !conta.temFamilia && (
            <Link href="/criar-familia" className={`${classesDoBotao("fantasma")} ${s.largo}`}>
              Criar minha família
            </Link>
          )}
          {conta ? (
            <form action={sair}>
              <input type="hidden" name="voltar" value={enderecoDoConvite(codigo)} />
              <Botao type="submit" estilo="fantasma" className={s.largo}>
                Entrar com outro e-mail
              </Botao>
            </form>
          ) : (
            <Link href="/entrar" className={`${classesDoBotao("fantasma")} ${s.largo}`}>
              Ir para Entrar
            </Link>
          )}
        </div>
      </main>
    </div>
  );
}
