"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Botao, CampoTexto, Dialogo, EstadoDaTela, Icone, Mascote, Selecao, Selo } from "@taskbot/ui";
import { useAvisos } from "@/shared/avisos";
import { iconeOuPadrao, plural } from "@/shared/textos";
import { agoraNao, combinarEAprovar, marcarComoRealizada, mudarDia, type Resposta } from "./acoes";
import type { CriancaDasTrocas, Pedido, Trocas as DadosDasTrocas } from "./consulta";
import { diaCurto, PERIODOS, quandoCurto, SELO_DO_PEDIDO, textoDoConflito, type Periodo } from "./textos";
import s from "./trocas.module.css";

const pecas = (n: number) => `${n} ${plural(n, "peça", "peças")}`;
const minuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);
const enderecoDe = (crianca: string, periodo: Periodo) => `/trocas?${new URLSearchParams({ crianca, periodo })}`;

type Escolha = { modo: "aprovar" | "dia"; pedido: Pedido };

export function Trocas({ dados, tempoReal }: { dados: DadosDasTrocas; tempoReal?: ReactNode }) {
  const { fuso, hoje, periodo, criancas, crianca, pedidos } = dados;
  const router = useRouter();
  const [avisar, avisos] = useAvisos();
  const [escolha, setEscolha] = useState<Escolha | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [, iniciar] = useTransition();
  const pagina = useRef<HTMLHeadingElement>(null);
  const aguardando = pedidos.filter((p) => p.status === "aguardando");

  function agir(pedido: Pedido, acao: () => Promise<Resposta>, sucesso: string) {
    setOcupado(pedido.id);
    iniciar(async () => {
      const r = await acao();
      setOcupado(null);
      setEscolha(null);
      if (r.ok) avisar(sucesso);
      else if (r.conflito) avisar(textoDoConflito(`“${pedido.titulo}”`, r.conflito, fuso), "informacao");
      else avisar(r.erro ?? "Não conseguimos salvar agora.", "erro");
      // O item pode ter saído da tela: o foco vai para o título, depois que o diálogo devolve o foco
      requestAnimationFrame(() => pagina.current?.focus());
    });
  }

  const recusar = (p: Pedido) =>
    agir(p, () => agoraNao(p.id), `“${p.titulo}” ficou para depois. As peças de ${p.crianca.nome} estão livres de novo.`);
  const realizar = (p: Pedido) =>
    agir(p, () => marcarComoRealizada(p.id), `“${p.titulo}” foi realizada.${p.selo ? " O selo de família foi para todas as crianças." : ""}`);

  function confirmarDia(dia: string) {
    if (!escolha) return;
    const { modo, pedido: p } = escolha;
    const quando = dia ? ` para ${diaCurto(dia, hoje)}` : "";
    if (modo === "aprovar") agir(p, () => combinarEAprovar(p.id, dia), `Troca combinada com ${p.crianca.nome}${quando}: “${p.titulo}”.`);
    else agir(p, () => mudarDia(p.id, dia), dia ? `“${p.titulo}” ficou${quando}.` : `“${p.titulo}” ficou sem dia combinado.`);
  }

  return (
    <main className={s.pagina}>
      {tempoReal}
      <header className={s.cabecalho}>
        <div>
          <p className={s.sobrelinha}>Trocas e extrato</p>
          <h1 ref={pagina} tabIndex={-1} className={s.titulo}>
            Peças e pedidos da família
          </h1>
        </div>
        <nav aria-label="Extrato de qual criança" className={s.criancas}>
          {criancas.map((c) => (
            <Link key={c.id} href={enderecoDe(c.id, periodo)} className={s.crianca} aria-current={c.id === crianca.id ? "page" : undefined} replace scroll={false}>
              <Mascote expressao="feliz" tamanho={28} cor={c.cor} descricao="" />
              {c.nome}
            </Link>
          ))}
        </nav>
      </header>

      {aguardando.length > 0 && (
        <section className={s.aguardando} aria-labelledby="aguardando-titulo">
          <div className={s.topoDoCartao}>
            <h2 id="aguardando-titulo" className={s.tituloDoCartao}>
              {plural(aguardando.length, "Pedido aguardando você", "Pedidos aguardando você")}
            </h2>
            <Selo>{`${aguardando.length} ${plural(aguardando.length, "pedido", "pedidos")}`}</Selo>
          </div>
          <ul className={s.lista}>
            {aguardando.map((p) => (
              <li key={p.id} className={s.pedidoAguardando}>
                <IconeDaExperiencia nome={p.icone} />
                <p className={s.textos}>
                  <span className={s.nome}>
                    {p.crianca.nome} quer trocar {pecas(p.custo)} por “{p.titulo}”
                  </span>
                  <span className={s.detalhe}>
                    {[
                      `Pedido ${minuscula(quandoCurto(p.pedidoEm, fuso, hoje))}`,
                      `saldo de ${p.crianca.nome}: ${pecas(p.crianca.saldo.pieces)}, fica com ${p.crianca.saldo.pieces - p.custo}`,
                      p.selo && "vira selo de família",
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </p>
                <div className={s.acoes}>
                  <Botao estilo="neutro" disabled={ocupado === p.id} onClick={() => recusar(p)} aria-label={`Agora não: ${p.titulo}, de ${p.crianca.nome}`}>
                    Agora não
                  </Botao>
                  <Botao disabled={ocupado === p.id} onClick={() => setEscolha({ modo: "aprovar", pedido: p })} aria-label={`Combinar data e aprovar: ${p.titulo}, de ${p.crianca.nome}`}>
                    Combinar data e aprovar
                  </Botao>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className={s.duasColunas}>
        <Extrato dados={dados} onPeriodo={(novo) => router.replace(enderecoDe(crianca.id, novo), { scroll: false })} />
        <div className={s.coluna}>
          {[crianca, ...criancas.filter((c) => c.id !== crianca.id)].map((c) => (
            <PedidosDaCrianca
              key={c.id}
              crianca={c}
              pedidos={pedidos.filter((p) => p.crianca.id === c.id)}
              fuso={fuso}
              hoje={hoje}
              ocupado={ocupado}
              onMudarDia={(p) => setEscolha({ modo: "dia", pedido: p })}
              onRealizar={realizar}
            />
          ))}
        </div>
      </div>

      <DialogoDoDia key={escolha ? `${escolha.modo}-${escolha.pedido.id}` : "fechado"} escolha={escolha} hoje={hoje} enviando={ocupado !== null} onFechar={() => setEscolha(null)} onConfirmar={confirmarDia} />
      {avisos}
    </main>
  );
}

function IconeDaExperiencia({ nome }: { nome: string }) {
  return (
    <span className={s.icone} aria-hidden="true">
      <Icone nome={iconeOuPadrao(nome)} tamanho={24} />
    </span>
  );
}

function Extrato({ dados, onPeriodo }: { dados: DadosDasTrocas; onPeriodo: (p: Periodo) => void }) {
  const { fuso, hoje, periodo, crianca, extrato } = dados;
  const { pieces, reserved, available } = crianca.saldo;
  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby="extrato-titulo">
      <div className={s.topoDoExtrato}>
        <div>
          <h2 id="extrato-titulo" className={s.tituloDoCartao}>
            Extrato de {crianca.nome}
          </h2>
          <p className={s.detalhe}>
            Saldo {pecas(pieces)}
            {reserved > 0 && ` · ${reserved} ${plural(reserved, "reservada", "reservadas")} · ${available} ${plural(available, "disponível", "disponíveis")}`}
          </p>
        </div>
        <Selecao rotulo="Período" value={periodo} onChange={(e) => onPeriodo(e.target.value as Periodo)} className={s.periodo}>
          {Object.entries(PERIODOS).map(([valor, nome]) => (
            <option key={valor} value={valor}>
              {nome}
            </option>
          ))}
        </Selecao>
      </div>
      {extrato.length === 0 ? (
        <p className={s.vazio}>Nenhuma peça entrou ou saiu neste período.</p>
      ) : (
        <ul className={s.lista} aria-label={`Lançamentos de ${crianca.nome}, do mais novo ao mais antigo`}>
          {extrato.map((l) => (
            <li key={l.chave} className={s.linha}>
              <span className={s.quando}>{quandoCurto(l.quando, fuso, hoje)}</span>
              <p className={s.textos}>
                <span className={s.nome}>{l.titulo}</span>
                <span className={s.detalhe}>{l.detalhe}</span>
              </p>
              <p className={s.valores}>
                <span className={l.valor > 0 ? s.entrada : s.saida}>
                  <span className={s.oculto}>{l.valor > 0 ? "entrou " : "saiu "}</span>
                  {l.valor > 0 ? `+${l.valor}` : `−${-l.valor}`}
                </span>
                <span className={s.detalhe}>{l.disponivel !== undefined ? `disponível ${l.disponivel}` : `saldo ${l.saldo}`}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface PedidosDaCriancaProps {
  crianca: CriancaDasTrocas;
  pedidos: Pedido[];
  fuso: string;
  hoje: string;
  ocupado: string | null;
  onMudarDia: (p: Pedido) => void;
  onRealizar: (p: Pedido) => void;
}

function PedidosDaCrianca({ crianca, pedidos, fuso, hoje, ocupado, onMudarDia, onRealizar }: PedidosDaCriancaProps) {
  const id = useId();
  if (pedidos.length === 0) {
    return (
      <EstadoDaTela
        tipo="vazio"
        titulo={`Nenhum pedido de ${crianca.nome}`}
        texto={`${crianca.nome} tem ${pecas(crianca.saldo.available)}. Quando pedir uma troca, ela aparece aqui.`}
      />
    );
  }
  return (
    <section className={`cartao ${s.cartao}`} aria-labelledby={`${id}-titulo`}>
      <h2 id={`${id}-titulo`} className={s.tituloDoCartao}>
        Pedidos de {crianca.nome}
      </h2>
      <ul className={s.lista}>
        {pedidos.map((p) => {
          const selo = SELO_DO_PEDIDO[p.status];
          return (
            <li key={p.id} className={s.pedido}>
              <IconeDaExperiencia nome={p.icone} />
              <p className={s.textos}>
                <span className={s.nome}>{p.titulo}</span>
                <span className={s.detalhe}>{[pecas(p.custo), situacao(p, fuso, hoje)].join(" · ")}</span>
                {p.decisao && <span className={s.detalhe}>{decisao(p, fuso, hoje)}</span>}
              </p>
              <Selo tom={selo.tom}>{selo.texto}</Selo>
              {p.status === "combinada" && (
                <div className={s.acoesDoPedido}>
                  <Botao estilo="fantasma" tamanho="mini" disabled={ocupado === p.id} onClick={() => onMudarDia(p)} aria-label={`Mudar dia: ${p.titulo}`}>
                    Mudar dia
                  </Botao>
                  <Botao estilo="suave" tamanho="mini" disabled={ocupado === p.id} onClick={() => onRealizar(p)} aria-label={`Marcar como realizada: ${p.titulo}`}>
                    Marcar como realizada
                  </Botao>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function situacao(p: Pedido, fuso: string, hoje: string) {
  if (p.status === "aguardando") return `pedido ${minuscula(quandoCurto(p.pedidoEm, fuso, hoje)).replace(/, \d\d:\d\d$/, "")}`;
  if (p.status === "combinada") return p.dia ? `combinado para ${diaCurto(p.dia, hoje)}` : "combinar dia";
  if (p.status === "realizada") return "realizada";
  return `pedido ${minuscula(quandoCurto(p.pedidoEm, fuso, hoje))}`;
}

const VERBO: Partial<Record<Pedido["status"], string>> = { combinada: "Aprovada", realizada: "Aprovada", recusada: "Agora não", cancelada: "Cancelado" };

function decisao(p: Pedido, fuso: string, hoje: string) {
  const { por, em } = p.decisao!;
  return `${VERBO[p.status] ?? "Decidido"} por ${por} · ${minuscula(quandoCurto(em, fuso, hoje))}`;
}

function DialogoDoDia({ escolha, hoje, enviando, onFechar, onConfirmar }: { escolha: Escolha | null; hoje: string; enviando: boolean; onFechar: () => void; onConfirmar: (dia: string) => void }) {
  const id = useId();
  const p = escolha?.pedido;
  const aprovar = escolha?.modo === "aprovar";

  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    onConfirmar(String(new FormData(e.currentTarget).get("dia") ?? ""));
  }

  return (
    <Dialogo
      aberto={escolha !== null}
      onFechar={onFechar}
      sobrelinha={p ? `${p.crianca.nome} · ${pecas(p.custo)}` : undefined}
      titulo={aprovar ? `Combinar “${p?.titulo ?? ""}”` : `Mudar o dia de “${p?.titulo ?? ""}”`}
      acoes={
        <>
          <Botao estilo="neutro" onClick={onFechar}>
            Cancelar
          </Botao>
          <Botao type="submit" form={id} carregando={enviando}>
            {enviando ? "Salvando…" : aprovar ? "Aprovar" : "Salvar dia"}
          </Botao>
        </>
      }
    >
      <form id={id} onSubmit={enviar} className={s.formulario}>
        <CampoTexto rotulo="Dia combinado (opcional)" name="dia" type="date" min={hoje} defaultValue={p?.dia} />
        <p className={s.detalhe}>
          {aprovar
            ? `As ${pecas(p?.custo ?? 0)} saem do saldo de ${p?.crianca.nome ?? ""} agora. Sem dia, a troca fica como “combinar dia”.`
            : "Deixe vazio para tirar o dia combinado."}
        </p>
      </form>
    </Dialogo>
  );
}
