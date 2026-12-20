"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import type { Reward } from "@taskbot/domain";
import { Botao, CaixaDeSelecao, CampoTexto, classesDoBotao, Dialogo, EstadoDaTela, Icone, Selecao, Selo } from "@taskbot/ui";
import { useAvisos, type Avisar } from "@/shared/avisos";
import { iconeOuPadrao, plural } from "@/shared/textos";
import { removerExperiencia, salvarExperiencia, type Resposta } from "./acoes";
import { ICONES_DE_EXPERIENCIA, listaDeNomes } from "./textos";
import s from "./recompensas.module.css";

interface RecompensasProps {
  experiencias: Reward[];
  /** Nomes das crianças, para dizer em que loja a experiência aparece. */
  criancas: string[];
}

export function Recompensas({ experiencias, criancas }: RecompensasProps) {
  const [avisar, avisos] = useAvisos();
  const [aberta, setAberta] = useState<string | null>(null);
  const [remover, setRemover] = useState<Reward | null>(null);
  const [removendo, iniciarRemocao] = useTransition();
  const ultima = useRef<string | null>(null);
  const pagina = useRef<HTMLHeadingElement>(null);

  // Ao fechar o editor, o foco volta para a linha; se ela saiu da lista, para o título da página
  useEffect(() => {
    if (aberta === null && ultima.current !== null) (document.getElementById(`editar-${ultima.current}`) ?? pagina.current)?.focus();
    ultima.current = aberta;
  }, [aberta]);

  const loja = criancas.length > 0 ? `na loja de ${listaDeNomes(criancas)}` : "na loja das crianças";
  const emEdicao = experiencias.find((e) => e.id === aberta);

  function confirmarRemocao() {
    if (!remover) return;
    const alvo = remover;
    iniciarRemocao(async () => {
      const r = await removerExperiencia(alvo.id);
      setRemover(null);
      if (r.erro) return avisar(r.erro, "erro");
      if (aberta === alvo.id) setAberta(null);
      else pagina.current?.focus();
      avisar(`“${alvo.title}” saiu da loja.`);
    });
  }

  return (
    <main className={s.pagina}>
      <header className={s.cabecalho}>
        <div>
          <p className={s.sobrelinha}>Recompensas e experiências</p>
          <h1 ref={pagina} tabIndex={-1} className={s.titulo}>
            O que a família pode viver junta
          </h1>
        </div>
        <Link href="/trocas" className={classesDoBotao("neutro")}>
          Ver pedidos de troca
        </Link>
      </header>
      <div className={s.duasColunas}>
        {experiencias.length === 0 ? (
          <EstadoDaTela tipo="vazio" titulo="Nenhuma experiência na loja" texto={`O que você cadastrar aparece ${loja}.`} />
        ) : (
          <div className={`cartao ${s.cartao}`}>
            <ul className={s.lista} aria-label="Experiências na loja">
              {experiencias.map((e) => (
                <li key={e.id} className={s.experiencia} aria-current={e.id === aberta || undefined}>
                  <span className={s.icone} aria-hidden="true">
                    <Icone nome={iconeOuPadrao(e.icon)} tamanho={24} />
                  </span>
                  <span className={s.nome}>{e.title}</span>
                  <span className={s.selos}>
                    {e.familySeal && <Selo tom="marca">vira selo de família</Selo>}
                    <Selo tom="peca">
                      {e.cost} {plural(e.cost, "peça", "peças")}
                    </Selo>
                  </span>
                  <span className={s.acoesDaLinha}>
                    <Botao id={`editar-${e.id}`} estilo="fantasma" tamanho="mini" onClick={() => setAberta(e.id)} aria-label={`Editar ${e.title}`}>
                      Editar
                    </Botao>
                    <Botao estilo="neutro" tamanho="mini" onClick={() => setRemover(e)} aria-label={`Remover ${e.title}`}>
                      Remover
                    </Botao>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Formulario key={emEdicao?.id ?? "nova"} experiencia={emEdicao} loja={loja} avisar={avisar} onSair={() => setAberta(null)} />
      </div>
      <Dialogo
        aberto={remover !== null}
        onFechar={() => setRemover(null)}
        titulo={`Remover “${remover?.title ?? ""}”?`}
        acoes={
          <>
            <Botao estilo="neutro" onClick={() => setRemover(null)}>
              Cancelar
            </Botao>
            <Botao carregando={removendo} onClick={confirmarRemocao}>
              {removendo ? "Removendo…" : "Remover"}
            </Botao>
          </>
        }
      >
        <p>Ela sai {loja.replace(/^na /, "da ")}. Os pedidos que já existem continuam e podem ser decididos em Trocas e extrato.</p>
      </Dialogo>
      {avisos}
    </main>
  );
}

function Formulario({ experiencia, loja, avisar, onSair }: { experiencia?: Reward; loja: string; avisar: Avisar; onSair: () => void }) {
  const id = useId();
  const [resposta, setResposta] = useState<Resposta>({});
  const { erro, erros = {} } = resposta;
  const [enviando, enviar] = useTransition();
  const formulario = useRef<HTMLFormElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  const editando = experiencia !== undefined;

  useEffect(() => {
    if (editando) titulo.current?.focus();
  }, [editando]);
  useEffect(() => formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), [resposta]);

  function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const campos = e.currentTarget;
    const form = new FormData(campos);
    enviar(async () => {
      const r = await salvarExperiencia(experiencia?.id, form);
      setResposta(r);
      if (r.erro || r.erros) return;
      const nome = String(form.get("titulo")).trim();
      avisar(experiencia ? `“${nome}” foi salva.` : `“${nome}” agora aparece ${loja}.`);
      if (experiencia) onSair();
      else campos.reset();
    });
  }

  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} ref={titulo} tabIndex={-1} className={s.tituloDoCartao}>
        {experiencia ? "Editar experiência" : "Nova experiência"}
      </h2>
      <form ref={formulario} onSubmit={salvar} className={s.formulario} aria-busy={enviando || undefined} noValidate>
        <CampoTexto
          rotulo="Experiência"
          name="titulo"
          autoComplete="off"
          required
          maxLength={60}
          placeholder="Ex.: Noite de jogos de tabuleiro"
          defaultValue={experiencia?.title}
          erro={erros.titulo}
        />
        <div className={s.linha}>
          <Selecao rotulo="Ícone" name="icone" defaultValue={experiencia ? iconeOuPadrao(experiencia.icon) : "bola"}>
            {ICONES_DE_EXPERIENCIA.map((i) => (
              <option key={i.nome} value={i.nome}>
                {i.rotulo}
              </option>
            ))}
          </Selecao>
          <CampoTexto
            rotulo="Custo (peças)"
            name="custo"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={500}
            step={1}
            defaultValue={experiencia?.cost ?? 30}
            erro={erros.custo}
          />
        </div>
        <CaixaDeSelecao name="selo" rotulo="Feita junto com a família (vira selo)" defaultChecked={experiencia?.familySeal ?? false} />
        <p className={s.nota}>Prefira experiências juntos a objetos. Elas aparecem na loja das duas interfaces.</p>
        {experiencia && <p className={s.nota}>Mudar o custo não muda os pedidos que já foram feitos.</p>}
        {erro && (
          <p role="alert" className={s.falha}>
            {erro}
          </p>
        )}
        <div className={s.acoes}>
          <Botao type="submit" carregando={enviando}>
            {enviando ? "Salvando…" : experiencia ? "Salvar" : "Adicionar"}
          </Botao>
          {experiencia && (
            <Botao estilo="fantasma" onClick={onSair}>
              Cancelar
            </Botao>
          )}
        </div>
      </form>
    </section>
  );
}
