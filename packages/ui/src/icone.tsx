import { cx } from "./cx";
import { ICONES } from "./ilustracoes";
import { desenhoDoMascote, type MascoteProps } from "./mascote";
import s from "./icone.module.css";

export type NomeIcone = keyof typeof ICONES;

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

/** O robô nas expressões e nas cores do Figma, com texto alternativo. */
export function Mascote({ tamanho = 120, flutuar = false, ...props }: MascoteProps) {
  const mascote = desenhoDoMascote(props);
  const decorativo = mascote.descricao === "";
  return (
    <svg
      role={decorativo ? undefined : "img"}
      aria-label={decorativo ? undefined : mascote.descricao}
      aria-hidden={decorativo || undefined}
      viewBox={mascote.viewBox}
      fill="none"
      width={tamanho}
      className={cx(s.mascote, flutuar && s.flutuar)}
      dangerouslySetInnerHTML={{ __html: mascote.svg }}
    />
  );
}
