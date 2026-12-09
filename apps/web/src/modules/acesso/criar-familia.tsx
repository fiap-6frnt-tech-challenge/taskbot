"use client";

import { useActionState } from "react";
import { Botao, CampoTexto, Logo } from "@taskbot/ui";
import { criarFamilia, sair } from "./acoes";
import { Etapas } from "./apresentacao";
import type { EstadoDoFormulario } from "./formularios";
import s from "./acesso.module.css";

/**
 * Criar família, a 2ª etapa do cadastro. Neste sprint cria só a família; crianças, PIN e convite
 * entram com os casos de uso do S2-08.
 */
export function TelaCriarFamilia({ pedirNome, demo }: { pedirNome: boolean; demo: boolean }) {
  const [estado, acao, enviando] = useActionState<EstadoDoFormulario, FormData>(criarFamilia, {});
  return (
    <main className={s.coluna}>
      <Logo altura={67} />
      <Etapas atual={2} />
      <h1>Quem faz parte da família?</h1>
      <p className={s.texto}>Comece pelo nome da família. As crianças entram depois, cada uma com perfil e PIN.</p>
      {demo && <p className="selo-demo">Modo demonstração: a família é sempre a Família Souza.</p>}
      <form id="form-familia" action={acao} className={s.formulario} aria-busy={enviando || undefined} noValidate>
        <section className={s.secao} aria-labelledby="secao-familia">
          <h2 id="secao-familia">Família</h2>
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
        </section>
        {estado.erro && (
          <p role="alert" className={s.erro}>
            {estado.erro}
          </p>
        )}
      </form>
      <div className={s.acoes}>
        {/* No lugar do "Voltar" do Figma: a conta já existe, então voltar é sair e entrar com outra */}
        <form action={sair}>
          <Botao type="submit" estilo="fantasma">
            Sair e entrar com outra conta
          </Botao>
        </form>
        <Botao type="submit" form="form-familia" carregando={enviando}>
          {enviando ? "Criando a família…" : "Criar família"}
        </Botao>
      </div>
    </main>
  );
}
