"use client";

import { useId, type InputHTMLAttributes } from "react";
import { cx } from "./cx";
import s from "./campo-de-pin.module.css";

const DIGITOS = 4;

export interface CampoDePinProps extends Pick<InputHTMLAttributes<HTMLInputElement>, "name" | "disabled" | "autoFocus"> {
  rotulo: string;
  /** O rótulo só para o leitor de tela, quando a tela já tem um título que diz o mesmo. */
  rotuloOculto?: boolean;
  dica?: string;
  erro?: string;
  valor: string;
  onMudar: (valor: string) => void;
}

function mensagem(digitados: number) {
  if (digitados === 0) return `Digite ${DIGITOS} números`;
  const faltam = DIGITOS - digitados;
  if (faltam === 0) return "PIN pronto";
  return faltam === 1 ? "Falta 1 número" : `Faltam ${faltam} números`;
}

/** PIN digitado pelo responsável ou pela criança (Figma: Formulários e feedback › Campo de PIN). Um campo só, por cima das 4 caixas. */
export function CampoDePin({ rotulo, rotuloOculto = false, dica, erro, valor, onMudar, ...props }: CampoDePinProps) {
  const id = useId();
  const pronto = valor.length === DIGITOS && !erro;
  return (
    <div className={s.campo}>
      <div className={s.textos}>
        <label htmlFor={id} className={rotuloOculto ? s.oculto : s.rotulo}>
          {rotulo}
        </label>
        {dica && (
          <p id={`${id}-dica`} className={s.dica}>
            {dica}
          </p>
        )}
      </div>
      <div className={s.entrada}>
        <div className={cx(s.caixas, pronto && s.pronto, erro !== undefined && s.comErro)}>
          <input
            {...props}
            id={id}
            type="password"
            inputMode="numeric"
            autoComplete="off"
            data-1p-ignore=""
            data-lpignore="true"
            value={valor}
            onChange={(e) => onMudar(e.currentTarget.value.replace(/\D/g, "").slice(0, DIGITOS))}
            aria-describedby={cx(dica && `${id}-dica`, `${id}-mensagem`)}
            aria-invalid={erro ? true : undefined}
            className={s.controle}
          />
          {Array.from({ length: DIGITOS }, (_, i) => (
            <span
              key={i}
              aria-hidden="true"
              className={cx(s.caixa, i < valor.length && s.cheia, i === Math.min(valor.length, DIGITOS - 1) && s.vez)}
            />
          ))}
        </div>
        <p id={`${id}-mensagem`} className={cx(s.mensagem, pronto && s.mensagemPronta, erro !== undefined && s.mensagemDeErro)} aria-live="polite">
          {erro ?? mensagem(valor.length)}
        </p>
      </div>
    </div>
  );
}
