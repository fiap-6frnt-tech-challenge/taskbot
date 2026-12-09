import type { ReactNode } from "react";
import { Icone, Logo, Mascote, type NomeIcone } from "@taskbot/ui";
import s from "./acesso.module.css";

/** Coluna lilás das telas de acesso (Figma: linha "Acesso"): logo, chamada e o que vier embaixo. */
export function Apresentacao({ chamada, children }: { chamada: string; children?: ReactNode }) {
  return (
    <section className={s.apresentacao} aria-label="Sobre o TaskBot">
      <Logo altura={67} />
      <p className={s.chamada}>{chamada}</p>
      {children}
    </section>
  );
}

export function TextoDeApresentacao() {
  return (
    <>
      <p className={s.texto}>
        A rotina da família e a agenda da escola num lugar só. A criança monta o próprio TaskBot com as habilidades que domina. Sem castigo
        e sem cobrança repetida.
      </p>
      <div className={s.mascote}>
        <Mascote expressao="felizComCheck" tamanho={120} />
      </div>
    </>
  );
}

export function Vantagens({ itens }: { itens: { icone: NomeIcone; texto: string }[] }) {
  return (
    <ul className={s.vantagens}>
      {itens.map((item) => (
        <li key={item.texto}>
          <Icone nome={item.icone} tamanho={40} />
          {item.texto}
        </li>
      ))}
    </ul>
  );
}

const ETAPAS = ["Conta", "Família", "Pronto"];

/** Etapas do cadastro (Conta → Família → Pronto). `atual` começa em 1. */
export function Etapas({ atual }: { atual: number }) {
  return (
    <ol className={s.etapas} aria-label="Etapas do cadastro">
      {ETAPAS.map((nome, i) => {
        const n = i + 1;
        const feita = n < atual;
        return (
          <li key={nome} aria-current={n === atual ? "step" : undefined} className={feita ? s.feita : n === atual ? s.atual : undefined}>
            <span className={s.numero} aria-hidden="true">
              {feita ? "✓" : n}
            </span>
            {nome}
            {feita && <span className={s.oculto}> (feita)</span>}
          </li>
        );
      })}
    </ol>
  );
}
