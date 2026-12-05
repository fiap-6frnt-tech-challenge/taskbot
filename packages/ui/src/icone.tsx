import { cx } from "./cx";
import { ICONES, MASCOTE } from "./ilustracoes";
import s from "./icone.module.css";

export type NomeIcone = keyof typeof ICONES;
export type ExpressaoMascote = keyof typeof MASCOTE;

/**
 * Ícone Duotone do Figma. Há um desenho para o Ateliê e outro para o Laboratório (usado também
 * na área dos pais); o CSS mostra o do `data-modo` mais próximo. Decorativo: o texto ao lado dá o sentido.
 */
export function Icone({ nome, tamanho = 24, className }: { nome: NomeIcone; tamanho?: number; className?: string }) {
  const icone = ICONES[nome];
  return (
    <span aria-hidden="true" className={cx(s.icone, className)} style={{ width: tamanho, height: tamanho }}>
      <svg viewBox="0 0 64 64" fill="none" className={s.atelie} dangerouslySetInnerHTML={{ __html: icone.atelie }} />
      <svg viewBox="0 0 64 64" fill="none" className={s.laboratorio} dangerouslySetInnerHTML={{ __html: icone.laboratorio }} />
    </span>
  );
}

const DESCRICOES: Record<ExpressaoMascote, string> = {
  feliz: "Faísca, o robô, feliz",
  incentivo: "Faísca, o robô, piscando para incentivar",
  foco: "Faísca, o robô, concentrado",
  pediuAjuda: "Faísca, o robô, chamando ajuda",
  esperando: "Faísca, o robô, esperando",
  comemora: "Faísca, o robô, comemorando",
  felizComCheck: "Faísca, o robô, feliz com o ✓ do peito aceso",
  comemoraComFaiscas: "Faísca, o robô, comemorando entre faíscas",
};

/** Faísca, o mascote, nas expressões do Figma. Tem texto alternativo; `descricao` troca o padrão (ex.: citar as peças). */
export function Mascote({ expressao, tamanho = 120, descricao }: { expressao: ExpressaoMascote; tamanho?: number; descricao?: string }) {
  const mascote = MASCOTE[expressao];
  return (
    <svg
      role="img"
      aria-label={descricao ?? DESCRICOES[expressao]}
      viewBox={mascote.viewBox}
      fill="none"
      width={tamanho}
      className={s.mascote}
      dangerouslySetInnerHTML={{ __html: mascote.svg }}
    />
  );
}
