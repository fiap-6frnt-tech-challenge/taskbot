"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import type { GuardianInvite } from "@taskbot/domain";
import { Avatar, Botao, CampoTexto, Dialogo, Selo } from "@taskbot/ui";
import type { Avisar } from "@/shared/avisos";
import { LinkDoConvite } from "@/shared/convite/link-do-convite";
import { erroDoEmail } from "@/shared/email";
import { cancelarConvite, convidarResponsavel } from "./acoes";
import s from "./familia.module.css";

export interface Responsavel {
  id: string;
  nome: string;
  email: string;
  voce: boolean;
}

export interface ConviteDaFamilia {
  convite: GuardianInvite;
  vencido: boolean;
  validade: string;
}

export function Responsaveis({ responsaveis, convites, avisar }: { responsaveis: Responsavel[]; convites: ConviteDaFamilia[]; avisar: Avisar }) {
  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby="responsaveis-titulo">
      <h2 id="responsaveis-titulo" className={s.tituloDoCartao}>
        Responsáveis
      </h2>
      <ul className={s.lista}>
        {responsaveis.map((r) => (
          <li key={r.id} className={s.pessoa}>
            <Avatar nome={r.nome} />
            <p className={s.textos}>
              <span className={s.nome}>
                {r.nome}
                {r.voce && " (você)"}
              </span>
              <span className={s.detalhe}>{r.email} · mesmas permissões</span>
            </p>
            <Selo tom="feito">Ativo</Selo>
          </li>
        ))}
        {convites.map((c) => (
          <Convite key={c.convite.id} {...c} avisar={avisar} />
        ))}
      </ul>
      <Convidar avisar={avisar} />
    </section>
  );
}

function Convite({ convite, vencido, validade, avisar }: ConviteDaFamilia & { avisar: Avisar }) {
  const [enviando, enviar] = useTransition();
  const [confirmar, setConfirmar] = useState(false);

  const cancelar = () =>
    enviar(async () => {
      const { erro } = await cancelarConvite(convite.id);
      setConfirmar(false);
      avisar(erro ?? "Convite cancelado. O link não funciona mais.", erro ? "erro" : "sucesso");
    });
  const convidarDeNovo = () =>
    enviar(async () => {
      const { erro } = await convidarResponsavel(convite.email);
      avisar(erro ?? "Convite novo criado, com outro link.", erro ? "erro" : "sucesso");
    });

  return (
    <li className={s.pessoa}>
      <Avatar nome={convite.email} />
      <p className={s.textos}>
        <span className={s.nome}>{convite.email}</span>
        <span className={s.detalhe}>{validade}</span>
      </p>
      <Selo tom={vencido ? "neutro" : "aguardando"}>{vencido ? "Convite vencido" : "Convite enviado"}</Selo>
      <div className={s.largo}>
        {vencido ? (
          <Botao estilo="suave" tamanho="mini" carregando={enviando} onClick={convidarDeNovo} aria-label={`Convidar de novo: ${convite.email}`}>
            Convidar de novo
          </Botao>
        ) : (
          <LinkDoConvite codigo={convite.code} email={convite.email}>
            <Botao estilo="fantasma" tamanho="mini" onClick={() => setConfirmar(true)} aria-label={`Cancelar convite de ${convite.email}`}>
              Cancelar convite
            </Botao>
          </LinkDoConvite>
        )}
      </div>
      <Dialogo
        aberto={confirmar}
        onFechar={() => setConfirmar(false)}
        titulo="Cancelar o convite?"
        acoes={
          <>
            <Botao estilo="neutro" onClick={() => setConfirmar(false)}>
              Voltar
            </Botao>
            <Botao carregando={enviando} onClick={cancelar}>
              {enviando ? "Cancelando…" : "Cancelar convite"}
            </Botao>
          </>
        }
      >
        <p>O link enviado para {convite.email} deixa de funcionar. Você pode convidar de novo quando quiser.</p>
      </Dialogo>
    </li>
  );
}

function Convidar({ avisar }: { avisar: Avisar }) {
  const [erro, setErro] = useState<string>();
  const [falha, setFalha] = useState<string>();
  const [enviando, enviar] = useTransition();
  const campo = useRef<HTMLFormElement>(null);

  function convidar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get("email") ?? "").trim();
    const invalido = erroDoEmail(email);
    setErro(invalido);
    setFalha(undefined);
    if (invalido) {
      campo.current?.querySelector("input")?.focus();
      return;
    }
    enviar(async () => {
      const r = await convidarResponsavel(email);
      if (r.erro || r.erros) {
        setFalha(r.erro ?? "Confira o e-mail.");
        return;
      }
      form.reset();
      avisar(`Convite de ${email} criado. Copie o link e envie para a pessoa.`);
    });
  }

  return (
    <form ref={campo} onSubmit={convidar} className={s.convidar} aria-busy={enviando || undefined} noValidate>
      <CampoTexto
        rotulo="Convidar responsável"
        name="email"
        type="email"
        autoComplete="off"
        required
        placeholder="nome@exemplo.com"
        erro={erro ?? falha}
        dica="Criamos um link que vale 48 horas. Você envia por onde preferir."
      />
      <Botao type="submit" carregando={enviando}>
        {enviando ? "Criando…" : "Criar convite"}
      </Botao>
    </form>
  );
}
