"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BarraDeAbas, BarraLateral, BarraLateralCompacta, CabecalhoMobile, type Perfil } from "@taskbot/ui";
import { ABAS_DOS_PAIS, ITENS_DOS_PAIS } from "./itens";
import type { Contadores } from "./pendencias";
import s from "./area-dos-pais.module.css";

/**
 * Contêiner da área dos pais (Mapa de navegação do Figma): barra lateral a partir de 1200 px,
 * barra compacta de 768 a 1199 px e cabeçalho com abas abaixo de 768 px. As três estão no HTML;
 * o CSS mostra uma só (as escondidas saem também da árvore de acessibilidade).
 */
export function AreaDosPais({ perfil, contadores, children }: { perfil?: Perfil; contadores: Contadores; children: ReactNode }) {
  const caminho = usePathname();
  const itens = ITENS_DOS_PAIS.map((item) => ({ ...item, contador: contadores[item.href] }));
  const ativo = itens.find((item) => caminho === item.href || caminho.startsWith(`${item.href}/`))?.href;
  const abas = itens.filter((item) => ABAS_DOS_PAIS.includes(item.href));
  const mais = itens.filter((item) => !ABAS_DOS_PAIS.includes(item.href));

  // O link dentro de um popover ("Mais" ou perfil) navega sem fechá-lo
  useEffect(() => {
    document.querySelectorAll<HTMLElement>(":popover-open").forEach((p) => p.hidePopover());
  }, [caminho]);

  return (
    <div data-modo="pais" className={s.area}>
      <a href="#conteudo" className={s.pular}>
        Pular para o conteúdo
      </a>
      <div className={s.lateral}>
        <BarraLateral itens={itens} ativo={ativo} Link={Link} perfil={perfil} />
      </div>
      <div className={s.compacta}>
        <BarraLateralCompacta itens={itens} ativo={ativo} Link={Link} perfil={perfil} />
      </div>
      <div className={s.cabecalho}>
        <CabecalhoMobile alertas={itens.find((item) => item.href === "/alertas")} perfil={perfil} Link={Link} />
      </div>
      <div id="conteudo" tabIndex={-1} className={s.conteudo}>
        {children}
      </div>
      <div className={s.abas}>
        <BarraDeAbas itens={abas} mais={mais} ativo={ativo} Link={Link} />
      </div>
    </div>
  );
}
