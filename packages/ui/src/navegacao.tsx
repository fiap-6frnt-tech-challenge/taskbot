import { useId, type AnchorHTMLAttributes, type ComponentType, type ReactNode } from "react";
import { cx } from "./cx";
import { Icone, type NomeIcone } from "./icone";
import { Logo } from "./logo";
import s from "./navegacao.module.css";

/** Um destino da navegação. Os mesmos itens servem à barra lateral, à compacta e às abas. */
export interface ItemDeNavegacao {
  href: string;
  rotulo: string;
  /** Rótulo da barra compacta e das abas (ex.: "Prêmios" para Recompensas). */
  rotuloCurto?: string;
  icone: NomeIcone;
  /** Pendências (em pêssego, nunca vermelho). 0 ou vazio esconde. */
  contador?: number;
}

/** O Link do framework (ex.: next/link) ou um <a> comum. */
export type ComponenteDeLink = ComponentType<AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }> | "a";

export interface Perfil {
  nome: string;
  /** Segunda linha, ex.: "Família Souza". */
  detalhe?: string;
  /** Ações do perfil, ex.: o botão Sair. */
  acoes?: ReactNode;
}

interface Navegacao {
  itens: ItemDeNavegacao[];
  /** href do item da página atual: recebe aria-current="page". */
  ativo?: string;
  Link?: ComponenteDeLink;
}

function Contador({ valor, sobreposto }: { valor?: number; sobreposto?: boolean }) {
  if (!valor) return null;
  return (
    <span className={cx(s.contador, sobreposto && s.sobreposto)}>
      <span aria-hidden="true">{valor > 99 ? "99+" : valor}</span>
      <span className={s.oculto}>{`, ${valor} ${valor === 1 ? "pendente" : "pendentes"}`}</span>
    </span>
  );
}

/** Item de menu: padrão, ativo (fundo marca/suave e contorno de 2 px) e com contador. Alvo mínimo de 48 px. */
export function ItemDeMenu({
  item,
  ativo = false,
  compacto = false,
  Link = "a",
}: {
  item: ItemDeNavegacao;
  ativo?: boolean;
  /** Barra compacta: ícone em cima e rótulo curto embaixo, alvo de 64 px. */
  compacto?: boolean;
  Link?: ComponenteDeLink;
}) {
  return (
    <Link href={item.href} aria-current={ativo ? "page" : undefined} className={cx(compacto ? s.itemCompacto : s.item, ativo && s.ativo)}>
      <Icone nome={item.icone} tamanho={compacto ? 30 : 32} />
      <span className={s.rotulo}>{compacto ? (item.rotuloCurto ?? item.rotulo) : item.rotulo}</span>
      <Contador valor={item.contador} sobreposto={compacto} />
    </Link>
  );
}

function Lista({ itens, ativo, Link, compacto }: Navegacao & { compacto?: boolean }) {
  return (
    <ul className={compacto ? s.listaCompacta : s.lista}>
      {itens.map((item) => (
        <li key={item.href}>
          <ItemDeMenu item={item} ativo={item.href === ativo} compacto={compacto} Link={Link} />
        </li>
      ))}
    </ul>
  );
}

/** Inicial do nome num círculo. Decorativo: o nome fica ao lado. */
export function Avatar({ nome, tamanho = 40 }: { nome: string; tamanho?: number }) {
  return (
    <span aria-hidden="true" className={s.avatar} style={{ width: tamanho, height: tamanho }}>
      {nome.trim().charAt(0).toUpperCase()}
    </span>
  );
}

function CartaoDePerfil({ perfil }: { perfil: Perfil }) {
  return (
    <div className={s.perfil}>
      <div className={s.identidade}>
        <Avatar nome={perfil.nome} tamanho={38} />
        <p className={s.quem}>
          <span className={s.nome}>{perfil.nome}</span>
          {perfil.detalhe && <span className={s.detalhe}>{perfil.detalhe}</span>}
        </p>
      </div>
      {perfil.acoes}
    </div>
  );
}

/** Avatar que abre o perfil num popover (barra compacta e cabeçalho do celular). */
function MenuDePerfil({ perfil, tamanho, lado }: { perfil: Perfil; tamanho: number; lado: "direita" | "abaixo" }) {
  const id = useId();
  return (
    <>
      <button type="button" popoverTarget={id} className={s.botaoRedondo} aria-label={`Perfil de ${perfil.nome}`}>
        <Avatar nome={perfil.nome} tamanho={tamanho} />
      </button>
      <div id={id} popover="auto" className={cx(s.flutuante, lado === "direita" ? s.aDireita : s.abaixo)}>
        <CartaoDePerfil perfil={perfil} />
      </div>
    </>
  );
}

/** Barra lateral do desktop (≥ 1200 px): 16 rem, logo, itens e perfil no rodapé. */
export function BarraLateral({
  itens,
  ativo,
  Link,
  perfil,
  legenda = "Área dos responsáveis",
  rotulo = "Principal",
}: Navegacao & { perfil?: Perfil; legenda?: string; rotulo?: string }) {
  return (
    <nav aria-label={rotulo} className={s.lateral}>
      <div className={s.marca}>
        <Logo altura={42} />
        <span className={s.legenda}>{legenda}</span>
      </div>
      <Lista itens={itens} ativo={ativo} Link={Link} />
      {perfil && (
        <div className={s.rodape}>
          <CartaoDePerfil perfil={perfil} />
        </div>
      )}
    </nav>
  );
}

/** Barra compacta do tablet (768–1199 px): 88 px, ícone e rótulo curto. */
export function BarraLateralCompacta({ itens, ativo, Link, perfil, rotulo = "Principal" }: Navegacao & { perfil?: Perfil; rotulo?: string }) {
  return (
    <nav aria-label={rotulo} className={s.compacta}>
      <Logo variante="simbolo" altura={42} />
      <Lista itens={itens} ativo={ativo} Link={Link} compacto />
      {perfil && (
        <div className={s.rodape}>
          <MenuDePerfil perfil={perfil} tamanho={44} lado="direita" />
        </div>
      )}
    </nav>
  );
}

function Aba({ item, ativo, Link = "a" }: { item: ItemDeNavegacao; ativo: boolean; Link?: ComponenteDeLink }) {
  return (
    <Link href={item.href} aria-current={ativo ? "page" : undefined} className={cx(s.aba, ativo && s.abaAtiva)}>
      <span className={s.capsula}>
        <Icone nome={item.icone} tamanho={24} />
      </span>
      {item.rotuloCurto ?? item.rotulo}
      <Contador valor={item.contador} sobreposto />
    </Link>
  );
}

/**
 * Barra de abas inferior do celular (< 768 px). `mais` vira a aba "Mais", que abre os outros destinos
 * num popover; ela fica destacada quando a página atual é um deles.
 */
export function BarraDeAbas({ itens, ativo, Link, mais, rotulo = "Principal" }: Navegacao & { mais?: ItemDeNavegacao[]; rotulo?: string }) {
  const id = useId();
  const maisAtivo = mais?.some((item) => item.href === ativo) ?? false;
  const pendentesEmMais = mais?.reduce((soma, item) => soma + (item.contador ?? 0), 0);
  return (
    <nav aria-label={rotulo} className={s.abas}>
      <ul className={s.listaDeAbas}>
        {itens.map((item) => (
          <li key={item.href}>
            <Aba item={item} ativo={item.href === ativo} Link={Link} />
          </li>
        ))}
        {mais && (
          <li>
            <button type="button" popoverTarget={id} className={cx(s.aba, maisAtivo && s.abaAtiva)}>
              <span className={s.capsula}>
                <Icone nome="engrenagem" tamanho={24} />
              </span>
              Mais
              <Contador valor={pendentesEmMais} sobreposto />
            </button>
            <div id={id} popover="auto" className={cx(s.flutuante, s.folhaMais)}>
              <Lista itens={mais} ativo={ativo} Link={Link} />
            </div>
          </li>
        )}
      </ul>
    </nav>
  );
}

/** Topo da web no celular: logo, alertas (com contador) e perfil. */
export function CabecalhoMobile({ alertas, perfil, Link = "a" }: { alertas?: ItemDeNavegacao; perfil?: Perfil; Link?: ComponenteDeLink }) {
  return (
    <header className={s.cabecalho}>
      <Logo altura={28} />
      <div className={s.acoesDoCabecalho}>
        {alertas && (
          <Link href={alertas.href} className={s.botaoRedondo}>
            <Icone nome="sino" tamanho={36} />
            <span className={s.oculto}>{alertas.rotulo}</span>
            <Contador valor={alertas.contador} sobreposto />
          </Link>
        )}
        {perfil && <MenuDePerfil perfil={perfil} tamanho={36} lado="abaixo" />}
      </div>
    </header>
  );
}
