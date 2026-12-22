"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { RobotColor } from "@taskbot/domain";
import { Botao, CampoTexto, Logo, Mascote } from "@taskbot/ui";
import { CamposDaCrianca } from "@/shared/crianca/campos-da-crianca";
import type { ErrosDaCrianca } from "@/shared/crianca/formulario";
import { carregarExemplo, criarFamilia, sair } from "./acoes";
import { Etapas } from "./apresentacao";
import { prefixoDaCrianca, type EstadoDaFamilia } from "./formularios";
import s from "./acesso.module.css";

function FamiliaDeExemplo() {
  const [estado, acao, carregando] = useActionState(carregarExemplo, {});
  return (
    <section className={s.secao} aria-labelledby="secao-exemplo">
      <h2 id="secao-exemplo">Só quer conhecer o TaskBot?</h2>
      <p className={s.legenda}>Comece com a Família Souza: Lia e Theo, com duas semanas de tarefas, agenda e recompensas. Dá para excluir depois, em Família.</p>
      <form action={acao}>
        <Botao type="submit" estilo="suave" carregando={carregando}>
          {carregando ? "Carregando…" : "Carregar família de exemplo"}
        </Botao>
      </form>
      {estado.erro && (
        <p role="alert" className={s.erro}>
          {estado.erro}
        </p>
      )}
    </section>
  );
}

export function TelaCriarFamilia({ pedirNome, demo, hoje }: { pedirNome: boolean; demo: boolean; hoje: string }) {
  const [estado, acao, enviando] = useActionState<EstadoDaFamilia, FormData>(criarFamilia, {});
  const [criancas, setCriancas] = useState(["1"]);
  const formulario = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [estado]);

  return (
    <main className={s.coluna}>
      <Logo altura={67} />
      <Etapas atual={2} />
      <h1>Quem faz parte da família?</h1>
      <p className={s.texto}>Cadastre as crianças. A interface muda sozinha pela idade e você pode fixar a que fizer mais sentido.</p>
      {demo && <p className="selo-demo">Modo demonstração: as crianças entram na Família Souza.</p>}
      {!demo && <FamiliaDeExemplo />}
      {/* onSubmit, e não action: o React resetaria os campos depois de um erro */}
      <form
        id="form-familia"
        ref={formulario}
        onSubmit={(e) => {
          e.preventDefault();
          const dados = new FormData(e.currentTarget);
          startTransition(() => acao(dados));
        }}
        className={s.formulario}
        aria-busy={enviando || undefined}
        noValidate
      >
        <section className={s.secao} aria-labelledby="secao-familia">
          <h2 id="secao-familia">Família</h2>
          {pedirNome && <CampoTexto rotulo="Seu nome" name="nome" autoComplete="name" required maxLength={60} erro={estado.erros?.nome} />}
          <CampoTexto rotulo="Nome da família" name="familia" autoComplete="off" required maxLength={60} placeholder="Ex.: Família Souza" erro={estado.erros?.familia} />
        </section>
        {criancas.map((chave, i) => (
          <Crianca
            key={chave}
            chave={chave}
            numero={i + 1}
            hoje={hoje}
            erros={estado.criancas?.[chave]}
            onRemover={criancas.length > 1 ? () => setCriancas((atuais) => atuais.filter((c) => c !== chave)) : undefined}
          />
        ))}
        <button type="button" className={s.adicionar} onClick={() => setCriancas((atuais) => [...atuais, String(Number(atuais.at(-1)) + 1)])}>
          + Adicionar outra criança
        </button>
        <section className={s.secao} aria-labelledby="secao-convite">
          <h2 id="secao-convite">Outro responsável (opcional)</h2>
          <CampoTexto
            rotulo="E-mail para convite"
            name="convite"
            type="email"
            autoComplete="off"
            placeholder="nome@exemplo.com"
            dica="Criamos um link para você enviar. A pessoa entra com a própria senha."
            erro={estado.erros?.convite}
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

interface CriancaProps {
  chave: string;
  numero: number;
  hoje: string;
  erros?: ErrosDaCrianca;
  onRemover?: () => void;
}

function Crianca({ chave, numero, hoje, erros, onRemover }: CriancaProps) {
  const [cor, setCor] = useState<RobotColor>("lavanda");
  const secao = useRef<HTMLElement>(null);

  useEffect(() => {
    if (chave !== "1") secao.current?.querySelector<HTMLInputElement>("input:not([type=hidden])")?.focus();
  }, [chave]);

  return (
    <section ref={secao} className={s.secao} aria-labelledby={`secao-crianca-${chave}`}>
      <div className={s.topoDaCrianca}>
        <h2 id={`secao-crianca-${chave}`}>Criança {numero}</h2>
        {onRemover && (
          <Botao estilo="fantasma" tamanho="mini" onClick={onRemover} aria-label={`Remover a criança ${numero}`}>
            Remover
          </Botao>
        )}
        <span aria-hidden="true">
          <Mascote expressao="feliz" tamanho={48} cor={cor} />
        </span>
      </div>
      <input type="hidden" name="crianca" value={chave} />
      <CamposDaCrianca hoje={hoje} prefixo={prefixoDaCrianca(chave)} erros={erros} comInterface comPin onRobo={setCor} />
    </section>
  );
}
