"use client";

import { Avatar, Botao, classesDoBotao, Mascote, Selecao } from "@taskbot/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { carregarMais } from "./acoes";
import type { LinhaDoHistorico } from "./atividade";
import type { Historico as Dados } from "./consulta";
import { enderecoDosFiltros, PERIODOS, rotuloDoDia, TIPOS, type Filtros } from "./textos";
import s from "./historico.module.css";

export function Historico({ dados, filtros: daUrl }: { dados: Dados; filtros: Filtros }) {
  const router = useRouter();
  // Os filtros mudam aqui na hora: duas trocas seguidas, antes de a página chegar, não perdem a primeira
  const [filtros, setFiltros] = useState(daUrl);
  const filtrar = (mudanca: Partial<Filtros>) => {
    const novos = { ...filtros, ...mudanca };
    setFiltros(novos);
    router.replace(enderecoDosFiltros(novos), { scroll: false });
  };
  const limpo = !filtros.crianca && !filtros.quem && !filtros.tipo && filtros.periodo === "7";

  return (
    <main className={s.pagina}>
      <header className={s.cabecalho}>
        <div>
          <p className={s.sobrelinha}>Família · Histórico</p>
          <h1 className={s.titulo}>Quem fez o quê</h1>
        </div>
        <Link href="/familia" className={classesDoBotao("neutro")}>
          Voltar para Família
        </Link>
      </header>

      <form className={s.filtros} aria-label="Filtros do histórico" onSubmit={(e) => e.preventDefault()}>
        <Selecao rotulo="Criança" value={filtros.crianca ?? ""} onChange={(e) => filtrar({ crianca: e.currentTarget.value || undefined })}>
          <option value="">Todas</option>
          {dados.criancas.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </Selecao>
        <Selecao rotulo="Quem" value={filtros.quem ?? ""} onChange={(e) => filtrar({ quem: e.currentTarget.value || undefined })}>
          <option value="">Todos</option>
          {dados.responsaveis.map((r) => (
            <option key={r.id} value={`r:${r.id}`}>
              {r.nome}
            </option>
          ))}
          {dados.criancas.map((c) => (
            <option key={c.id} value={`c:${c.id}`}>
              {c.nome}
            </option>
          ))}
        </Selecao>
        <Selecao rotulo="Tipo de ação" value={filtros.tipo ?? ""} onChange={(e) => filtrar({ tipo: (e.currentTarget.value || undefined) as Filtros["tipo"] })}>
          <option value="">Todas</option>
          {Object.entries(TIPOS).map(([valor, { rotulo }]) => (
            <option key={valor} value={valor}>
              {rotulo}
            </option>
          ))}
        </Selecao>
        <Selecao rotulo="Período" value={filtros.periodo} onChange={(e) => filtrar({ periodo: e.currentTarget.value as Filtros["periodo"] })}>
          {PERIODOS.map((p) => (
            <option key={p.valor} value={p.valor}>
              {p.rotulo}
            </option>
          ))}
        </Selecao>
        <Botao type="button" estilo="neutro" disabled={limpo} onClick={() => filtrar({ crianca: undefined, quem: undefined, tipo: undefined, periodo: "7" })}>
          Limpar filtros
        </Botao>
      </form>

      {/* A chave recomeça a lista (e as páginas carregadas) quando os filtros mudam */}
      <Lista key={enderecoDosFiltros(daUrl)} dados={dados} filtros={daUrl} />

      <p className={s.nota}>O histórico mostra ações dos responsáveis e das crianças. Nada é apagado: edições guardam o antes e o depois.</p>
    </main>
  );
}

function Lista({ dados, filtros }: { dados: Dados; filtros: Filtros }) {
  const [linhas, setLinhas] = useState(dados.linhas);
  const [mais, setMais] = useState(dados.mais);
  const [falhou, setFalhou] = useState(false);
  const [carregando, iniciar] = useTransition();
  const cores = new Map(dados.criancas.map((c) => [c.id, c.cor]));

  function carregar(cursor: string) {
    setFalhou(false);
    iniciar(async () => {
      const pagina = await carregarMais(filtros, cursor);
      if (!pagina) return setFalhou(true);
      setLinhas((atuais) => [...atuais, ...pagina.linhas]);
      setMais(pagina.mais);
    });
  }

  // Em ordem: as linhas já vêm da mais recente para a mais antiga
  const dias = new Map<string, LinhaDoHistorico[]>();
  for (const l of linhas) dias.set(l.dia, [...(dias.get(l.dia) ?? []), l]);

  return (
    <section className={`cartao ${s.cartao}`} aria-label="Ações registradas">
      {linhas.length === 0 && <p className={s.vazio}>Nenhuma ação com esses filtros.</p>}
      {[...dias].map(([dia, doDia]) => (
        <section key={dia} aria-labelledby={`dia-${dia}`}>
          <h2 id={`dia-${dia}`} className={s.dia}>
            {rotuloDoDia(dia, dados.hoje)}
          </h2>
          <ul className={s.lista}>
            {doDia.map((l) => (
              <Linha key={l.id} linha={l} cor={l.criancaQueFez ? cores.get(l.criancaQueFez) : undefined} />
            ))}
          </ul>
        </section>
      ))}
      {mais && (
        <div className={s.rodape}>
          <Botao estilo="neutro" onClick={() => carregar(mais)} carregando={carregando}>
            {carregando ? "Carregando…" : "Carregar dias anteriores"}
          </Botao>
          {falhou && (
            <p role="alert" className={s.erro}>
              Não conseguimos carregar agora. Tente de novo daqui a pouco.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function Linha({ linha, cor }: { linha: LinhaDoHistorico; cor?: Parameters<typeof Mascote>[0]["cor"] }) {
  return (
    <li className={s.linha}>
      {linha.criancaQueFez ? <Mascote expressao="feliz" tamanho={36} cor={cor} descricao="" /> : <Avatar nome={linha.quem} tamanho={36} />}
      <p className={s.textos}>
        <span className={s.acao}>
          {linha.quem} {linha.acao}
        </span>
        {linha.detalhe && <span className={s.detalhe}>{linha.detalhe}</span>}
      </p>
      <time dateTime={linha.em} className={s.hora}>
        {linha.hora}
      </time>
    </li>
  );
}
