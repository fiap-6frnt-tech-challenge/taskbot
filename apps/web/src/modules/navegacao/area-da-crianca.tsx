"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { BarraLateral, BarraLateralCompacta, CabecalhoMobile, type ItemDeNavegacao, type Perfil } from "@taskbot/ui";
import s from "./area-dos-pais.module.css";

// Oficina e Loja são P2 na web (docs/telas.md): só o dia
const ITENS: Record<"atelie" | "laboratorio", ItemDeNavegacao[]> = {
  atelie: [{ href: "/meu-dia", rotulo: "Meu dia", icone: "calendario" }],
  laboratorio: [{ href: "/meu-dia", rotulo: "Missões de hoje", rotuloCurto: "Missões", icone: "check" }],
};

/** Contêiner da área da criança, com os mesmos pontos de quebra da área dos pais. */
export function AreaDaCrianca({ modo, perfil, children }: { modo: "atelie" | "laboratorio"; perfil: Perfil; children: ReactNode }) {
  const itens = ITENS[modo];
  // A tarefa guiada também é parte do dia
  const ativo = "/meu-dia";
  return (
    <div className={s.area}>
      <a href="#conteudo" className={s.pular}>
        Pular para o conteúdo
      </a>
      <div className={s.lateral}>
        <BarraLateral itens={itens} ativo={ativo} Link={Link} perfil={perfil} legenda={modo === "atelie" ? "Ateliê de Inventores" : "Laboratório"} />
      </div>
      <div className={s.compacta}>
        <BarraLateralCompacta itens={itens} ativo={ativo} Link={Link} perfil={perfil} />
      </div>
      <div className={s.cabecalho}>
        <CabecalhoMobile perfil={perfil} Link={Link} />
      </div>
      <div id="conteudo" tabIndex={-1} className={s.conteudo}>
        {children}
      </div>
    </div>
  );
}
