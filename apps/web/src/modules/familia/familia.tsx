"use client";

import type { FamilyChild } from "@taskbot/domain";
import { Avatar, classesDoBotao } from "@taskbot/ui";
import Link from "next/link";
import { useAvisos } from "@/shared/avisos";
import type { LinhaDoHistorico } from "@/modules/historico";
import { Criancas } from "./criancas";
import { Responsaveis, type ConviteDaFamilia, type Responsavel } from "./responsaveis";
import { ExcluirFamilia } from "./excluir";
import s from "./familia.module.css";

interface FamiliaProps {
  nome: string;
  hoje: string;
  criancas: FamilyChild[];
  responsaveis: Responsavel[];
  convites: ConviteDaFamilia[];
  historico: LinhaDoHistorico[];
}

export function Familia({ nome, hoje, criancas, responsaveis, convites, historico }: FamiliaProps) {
  const [avisar, avisos] = useAvisos();
  return (
    <main className={s.pagina}>
      <header className={s.cabecalho}>
        <p className={s.sobrelinha}>Gestão da família</p>
        <h1 className={s.titulo}>{nome}</h1>
      </header>
      <Criancas criancas={criancas} hoje={hoje} avisar={avisar} />
      <div className={s.duasColunas}>
        <Responsaveis responsaveis={responsaveis} convites={convites} avisar={avisar} />
        <section className={`cartao ${s.cartao}`} aria-labelledby="historico-titulo">
          <h2 id="historico-titulo" className={s.tituloDoCartao}>
            Quem fez o quê
          </h2>
          {historico.length === 0 ? (
            <p className={s.explicacao}>As ações dos responsáveis aparecem aqui.</p>
          ) : (
            <ul className={s.lista}>
              {historico.map((h) => (
                <li key={h.id} className={s.pessoa}>
                  <Avatar nome={h.quem} tamanho={36} />
                  <p className={s.textos}>
                    <span className={s.nome}>
                      {h.quem} {h.acao}
                    </span>
                    <span className={s.detalhe}>{h.detalhe}</span>
                  </p>
                  <time dateTime={h.em} className={s.detalhe}>
                    {h.quando}
                  </time>
                </li>
              ))}
            </ul>
          )}
          <Link href="/familia/historico" className={classesDoBotao("suave", "mini")}>
            Ver histórico completo
          </Link>
        </section>
      </div>
      <ExcluirFamilia nome={nome} outros={responsaveis.filter((r) => !r.voce).map((r) => r.nome)} />
      {avisos}
    </main>
  );
}
