"use client";

import { startTransition, useEffect, useId, useOptimistic, useRef, useState, useTransition, type FormEvent } from "react";
import { isValidPin, type FamilyChild } from "@taskbot/domain";
import { AlternadorSegmentado, Botao, CampoDePin, Dialogo, Mascote } from "@taskbot/ui";
import type { Avisar } from "@/shared/avisos";
import { CamposDaCrianca } from "@/shared/crianca/campos-da-crianca";
import { plural } from "@/shared/textos";
import { cadastrarCrianca, editarCrianca, excluirCrianca, mudarInterface, trocarPin, type Resposta } from "./acoes";
import { ConfirmarExclusao } from "./excluir";
import { FormularioDoDialogo, useFocoNoErro } from "./formulario-do-dialogo";
import s from "./familia.module.css";

const INTERFACES = [
  { valor: "automatica", rotulo: "Automática pela idade" },
  { valor: "atelie", rotulo: "Ateliê · 6–10" },
  { valor: "laboratorio", rotulo: "Laboratório · 11–18" },
] as const;
type Interface = (typeof INTERFACES)[number]["valor"];

export function Criancas({ criancas, hoje, avisar }: { criancas: FamilyChild[]; hoje: string; avisar: Avisar }) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const quantas = useRef(criancas.length);
  // Excluir tira da tela o botão que tinha o foco: ele vai para o título da lista
  useEffect(() => {
    if (criancas.length < quantas.current) titulo.current?.focus();
    quantas.current = criancas.length;
  }, [criancas.length]);
  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby="criancas-titulo">
      <h2 id="criancas-titulo" ref={titulo} tabIndex={-1} className={s.tituloDoCartao}>
        Crianças e interface por idade
      </h2>
      <p className={s.explicacao}>
        A interface muda sozinha pela idade: até 10 anos, Ateliê (lúdico, cartões grandes, robô flutuando); a partir de 11, Laboratório (missões, árvore de
        habilidades, visual sóbrio). Você pode fixar a que fizer mais sentido.
      </p>
      {criancas.length > 0 && (
        <ul className={s.lista}>
          {criancas.map((c) => (
            <Crianca key={c.child.id} crianca={c} hoje={hoje} avisar={avisar} />
          ))}
        </ul>
      )}
      <NovaCrianca hoje={hoje} avisar={avisar} />
    </section>
  );
}

function Crianca({ crianca: { child, age, mode, pieces }, hoje, avisar }: { crianca: FamilyChild; hoje: string; avisar: Avisar }) {
  const [escolhida, setEscolhida] = useOptimistic<Interface>(child.interfaceOverride ?? "automatica");
  const [aberto, setAberto] = useState<"editar" | "pin" | "excluir" | null>(null);

  function mudar(valor: Interface) {
    startTransition(async () => {
      setEscolhida(valor);
      const { erro } = await mudarInterface(child.id, valor);
      if (erro) avisar(erro, "erro");
      else avisar(valor === "automatica" ? `A interface de ${child.name} segue a idade.` : `A interface de ${child.name} ficou fixa.`);
    });
  }

  return (
    <li className={s.crianca}>
      <span aria-hidden="true">
        <Mascote expressao="feliz" tamanho={60} cor={child.robotColor} />
      </span>
      <div className={s.textos}>
        <h3 className={s.nome}>
          {child.name}, {age} {plural(age, "ano", "anos")} · robô {child.robotName}
        </h3>
        <p className={s.detalhe}>
          {[child.schoolYear, `${pieces} ${plural(pieces, "peça", "peças")}`, `usando ${mode === "atelie" ? "Ateliê" : "Laboratório"}`].filter(Boolean).join(" · ")}
        </p>
      </div>
      <div className={s.interface}>
        <AlternadorSegmentado legenda={`Interface de ${child.name}`} ocultarLegenda opcoes={INTERFACES} valor={escolhida} onMudar={mudar} />
      </div>
      <div className={s.acoes}>
        <Botao estilo="fantasma" tamanho="mini" onClick={() => setAberto("editar")} aria-label={`Editar ${child.name}`}>
          Editar
        </Botao>
        <Botao estilo="fantasma" tamanho="mini" onClick={() => setAberto("pin")} aria-label={`Trocar PIN de ${child.name}`}>
          Trocar PIN
        </Botao>
        <Botao estilo="fantasma" tamanho="mini" onClick={() => setAberto("excluir")} aria-label={`Excluir perfil de ${child.name}`}>
          Excluir perfil
        </Botao>
      </div>
      <EditarCrianca crianca={child} hoje={hoje} aberto={aberto === "editar"} onFechar={() => setAberto(null)} avisar={avisar} />
      <TrocarPin crianca={child} aberto={aberto === "pin"} onFechar={() => setAberto(null)} avisar={avisar} />
      <ConfirmarExclusao
        titulo={`Excluir o perfil de ${child.name}?`}
        nome={child.name}
        botao="Excluir perfil"
        aberto={aberto === "excluir"}
        onFechar={() => setAberto(null)}
        excluir={(confirmacao) => excluirCrianca(child.id, confirmacao)}
        onExcluido={() => {
          setAberto(null);
          avisar("Perfil excluído, com todos os dados.");
        }}
      >
        <p className={s.explicacao}>
          Somem agora, para sempre: tarefas, agenda, peças, conquistas, trocas e o histórico de {child.name}. O acesso com o PIN para de funcionar.
        </p>
      </ConfirmarExclusao>
    </li>
  );
}

function NovaCrianca({ hoje, avisar }: { hoje: string; avisar: Avisar }) {
  const [resposta, setResposta] = useState<Resposta>({});
  // Chave nova esvazia os campos sem tirar o foco do botão
  const [cadastro, setCadastro] = useState(0);
  const [enviando, enviar] = useTransition();
  const formulario = useFocoNoErro(resposta);

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    enviar(async () => {
      const r = await cadastrarCrianca(form);
      setResposta(r);
      if (r.erro || r.erros) return;
      setCadastro((n) => n + 1);
      avisar(r.pendencia ?? `${form.get("nome")} entrou na família. Agora é só entrar com o PIN.`, r.pendencia ? "ajuda" : "sucesso");
    });
  }

  return (
    <form ref={formulario} onSubmit={salvar} className={s.formulario} aria-labelledby="nova-crianca" aria-busy={enviando || undefined} noValidate>
      <h3 id="nova-crianca" className={s.subtitulo}>
        Cadastrar criança
      </h3>
      <CamposDaCrianca key={cadastro} hoje={hoje} erros={resposta.erros} comPin />
      {resposta.erro && (
        <p role="alert" className={s.falha}>
          {resposta.erro}
        </p>
      )}
      <Botao type="submit" carregando={enviando} className={s.inicio}>
        {enviando ? "Cadastrando…" : "Cadastrar e criar acesso"}
      </Botao>
    </form>
  );
}

interface DialogoDaCriancaProps {
  crianca: FamilyChild["child"];
  aberto: boolean;
  onFechar: () => void;
  avisar: Avisar;
}

function AcoesDoDialogo({ form, enviando, onFechar }: { form: string; enviando: boolean; onFechar: () => void }) {
  return (
    <>
      <Botao estilo="neutro" onClick={onFechar}>
        Cancelar
      </Botao>
      <Botao type="submit" form={form} carregando={enviando}>
        {enviando ? "Salvando…" : "Salvar"}
      </Botao>
    </>
  );
}

function EditarCrianca({ crianca, hoje, aberto, onFechar, avisar }: DialogoDaCriancaProps & { hoje: string }) {
  const id = useId();
  const [enviando, setEnviando] = useState(false);
  return (
    <Dialogo aberto={aberto} onFechar={onFechar} titulo={`Editar ${crianca.name}`} acoes={<AcoesDoDialogo form={id} enviando={enviando} onFechar={onFechar} />}>
      {aberto && (
        <FormularioDoDialogo
          id={id}
          onEnviando={setEnviando}
          enviar={(form) => editarCrianca(crianca.id, form)}
          onSalvo={() => {
            onFechar();
            avisar("Perfil salvo.");
          }}
        >
          {(resposta) => <CamposDaCrianca hoje={hoje} crianca={crianca} erros={resposta.erros} />}
        </FormularioDoDialogo>
      )}
    </Dialogo>
  );
}

function TrocarPin({ crianca, aberto, onFechar, avisar }: DialogoDaCriancaProps) {
  const id = useId();
  const [enviando, setEnviando] = useState(false);
  return (
    <Dialogo aberto={aberto} onFechar={onFechar} titulo={`PIN de ${crianca.name}`} acoes={<AcoesDoDialogo form={id} enviando={enviando} onFechar={onFechar} />}>
      {aberto && (
        <FormularioDoDialogo
          id={id}
          onEnviando={setEnviando}
          enviar={(form) => trocarPin(crianca.id, String(form.get("pin") ?? ""))}
          onSalvo={() => {
            onFechar();
            avisar(`PIN de ${crianca.name} trocado. O antigo não entra mais.`);
          }}
        >
          {(resposta) => <PinNovo erro={resposta.erros?.pin} />}
        </FormularioDoDialogo>
      )}
    </Dialogo>
  );
}

function PinNovo({ erro }: { erro?: string }) {
  const [pin, setPin] = useState("");
  return <CampoDePin rotulo="PIN novo" dica="O PIN antigo deixa de valer, e o acesso bloqueado por tentativas volta a funcionar." name="pin" valor={pin} onMudar={setPin} erro={isValidPin(pin) ? undefined : erro} />;
}
