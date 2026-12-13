"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import type { SchoolEvent } from "@taskbot/domain";
import { Botao, CampoTexto, classesDoBotao, Dialogo, EstadoDaTela, Selecao, Selo } from "@taskbot/ui";
import { useAvisos, type Avisar } from "@/shared/avisos";
import { diaDaSemana, DIAS_DA_SEMANA, MESES, TIPOS_DE_COMPROMISSO } from "@/shared/textos";
import { apagarCompromisso, salvarCompromisso, type Resposta } from "./acoes";
import { TOM_DO_TIPO } from "./textos";
import s from "./agenda.module.css";

interface AgendaProps {
  eventos: SchoolEvent[];
  criancas: { id: string; nome: string }[];
  hoje: string;
}

function porMes(eventos: SchoolEvent[]) {
  const meses = new Map<string, SchoolEvent[]>();
  for (const e of eventos) meses.set(e.date.slice(0, 7), [...(meses.get(e.date.slice(0, 7)) ?? []), e]);
  return [...meses];
}

export function Agenda({ eventos, criancas, hoje }: AgendaProps) {
  const [avisar, avisos] = useAvisos();
  const [aberto, setAberto] = useState<string | null>(null);
  const ultimo = useRef<string | null>(null);
  const pagina = useRef<HTMLHeadingElement>(null);

  // Ao fechar o editor, o foco volta para a linha; se ela saiu da agenda, para o título da página
  useEffect(() => {
    if (aberto === null && ultimo.current !== null) (document.getElementById(`editar-${ultimo.current}`) ?? pagina.current)?.focus();
    ultimo.current = aberto;
  }, [aberto]);

  const emEdicao = eventos.find((e) => e.id === aberto);
  const nomes = new Map(criancas.map((c) => [c.id, c.nome]));
  return (
    <main className={s.pagina}>
      <header>
        <p className={s.sobrelinha}>Agenda escolar</p>
        <h1 ref={pagina} tabIndex={-1} className={s.titulo}>Provas, entregas e eventos</h1>
      </header>
      <div className={s.duasColunas}>
        {eventos.length === 0 ? (
          <EstadoDaTela tipo="vazio" titulo="Nada na agenda por enquanto" texto="O que você adicionar aparece aqui, no painel da semana e no dia da criança." />
        ) : (
          <div className={`cartao ${s.cartao}`}>
            {porMes(eventos).map(([mes, doMes]) => (
              <section key={mes} aria-labelledby={`mes-${mes}`}>
                <h2 id={`mes-${mes}`} className={s.mes}>
                  {MESES[Number(mes.slice(5)) - 1]}
                  {mes.slice(0, 4) !== hoje.slice(0, 4) && ` de ${mes.slice(0, 4)}`}
                </h2>
                <ul className={s.lista}>
                  {doMes.map((e) => (
                    <li key={e.id} className={s.compromisso} aria-current={e.id === aberto || undefined}>
                      <time dateTime={e.date} className={s.data}>
                        <span className={s.dia}>{Number(e.date.slice(8))}</span>
                        <span className={s.detalhe}>{e.date === hoje ? "Hoje" : DIAS_DA_SEMANA[diaDaSemana(e.date)]}</span>
                      </time>
                      <p className={s.textos}>
                        <span className={s.nome}>{e.title}</span>
                        <span className={s.detalhe}>{[nomes.get(e.childId), e.time?.replace(":", "h")].filter(Boolean).join(" · ")}</span>
                      </p>
                      <Selo tom={TOM_DO_TIPO[e.kind]}>{TIPOS_DE_COMPROMISSO[e.kind]}</Selo>
                      <Botao id={`editar-${e.id}`} estilo="fantasma" tamanho="mini" onClick={() => setAberto(e.id)} aria-label={`Editar ${e.title}`}>
                        Editar
                      </Botao>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
        {criancas.length === 0 ? (
          <section className={`cartao ${s.cartao}`}>
            <h2 className={s.tituloDoCartao}>Adicionar compromisso</h2>
            <p className={s.nota}>Cada compromisso é de uma criança. Cadastre a primeira em Família.</p>
            <Link href="/familia" className={`${classesDoBotao()} ${s.inicio}`}>
              Ir para Família
            </Link>
          </section>
        ) : (
          <Formulario key={emEdicao?.id ?? "novo"} evento={emEdicao} criancas={criancas} hoje={hoje} avisar={avisar} onSair={() => setAberto(null)} />
        )}
      </div>
      {avisos}
    </main>
  );
}

function Formulario({ evento, criancas, hoje, avisar, onSair }: { evento?: SchoolEvent; criancas: AgendaProps["criancas"]; hoje: string; avisar: Avisar; onSair: () => void }) {
  const id = useId();
  const [resposta, setResposta] = useState<Resposta>({});
  const { erro, erros = {} } = resposta;
  const [enviando, enviar] = useTransition();
  const [apagando, apagar] = useTransition();
  const [confirmar, setConfirmar] = useState(false);
  const formulario = useRef<HTMLFormElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const editando = evento !== undefined;

  useEffect(() => {
    if (editando) titulo.current?.focus();
  }, [editando]);
  useEffect(() => formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), [resposta]);

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campos = e.currentTarget;
    const form = new FormData(campos);
    enviar(async () => {
      const r = await salvarCompromisso(evento?.id, form);
      setResposta(r);
      if (r.erro || r.erros) return;
      avisar(evento ? "Compromisso salvo." : `“${String(form.get("titulo")).trim()}” entrou na agenda.`);
      if (evento) onSair();
      else campos.reset();
    });
  }

  function confirmarApagar() {
    if (!evento) return;
    apagar(async () => {
      const r = await apagarCompromisso(evento.id);
      setConfirmar(false);
      if (r.erro) return avisar(r.erro, "erro");
      onSair();
      avisar(`“${evento.title}” saiu da agenda.`);
    });
  }

  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1} className={s.tituloDoCartao}>
        {evento ? "Editar compromisso" : "Adicionar compromisso"}
      </h2>
      <form ref={formulario} onSubmit={salvar} className={s.formulario} aria-busy={enviando || undefined} noValidate>
        <div className={s.linha}>
          <Selecao rotulo="Criança" name="crianca" required defaultValue={evento?.childId ?? criancas[0]?.id} erro={erros.crianca}>
            {criancas.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome}
              </option>
            ))}
          </Selecao>
          <Selecao rotulo="Tipo" name="tipo" required defaultValue={evento?.kind ?? "prova"} erro={erros.tipo}>
            {Object.entries(TIPOS_DE_COMPROMISSO).map(([valor, nome]) => (
              <option key={valor} value={valor}>
                {nome}
              </option>
            ))}
          </Selecao>
        </div>
        <CampoTexto
          rotulo="Título"
          name="titulo"
          autoComplete="off"
          required
          maxLength={60}
          placeholder="Ex.: Prova de Português"
          defaultValue={evento?.title}
          erro={erros.titulo}
        />
        <div className={s.quando}>
          <CampoTexto rotulo="Data" name="data" type="date" required min={hoje} defaultValue={evento?.date ?? hoje} erro={erros.data} />
          <CampoTexto rotulo="Horário (opcional)" name="horario" type="time" defaultValue={evento?.time} erro={erros.horario} />
        </div>
        <p className={s.nota}>Aparece no painel da semana e no dia da criança.</p>
        {erro && (
          <p role="alert" className={s.falha}>
            {erro}
          </p>
        )}
        <div className={s.acoes}>
          <Botao type="submit" carregando={enviando}>
            {enviando ? "Salvando…" : evento ? "Salvar" : "Adicionar"}
          </Botao>
          {evento && (
            <>
              <Botao estilo="fantasma" onClick={onSair}>
                Cancelar
              </Botao>
              <Botao estilo="fantasma" className={s.apagar} onClick={() => setConfirmar(true)}>
                Apagar
              </Botao>
            </>
          )}
        </div>
      </form>
      {evento && (
        <Dialogo
          aberto={confirmar}
          onFechar={() => setConfirmar(false)}
          titulo={`Apagar “${evento.title}”?`}
          acoes={
            <>
              <Botao estilo="neutro" onClick={() => setConfirmar(false)}>
                Cancelar
              </Botao>
              <Botao carregando={apagando} onClick={confirmarApagar}>
                {apagando ? "Apagando…" : "Apagar"}
              </Botao>
            </>
          }
        >
          <p>O compromisso sai da agenda, do painel e do dia de {criancas.find((c) => c.id === evento.childId)?.nome ?? "quem participa"}.</p>
        </Dialogo>
      )}
    </section>
  );
}
