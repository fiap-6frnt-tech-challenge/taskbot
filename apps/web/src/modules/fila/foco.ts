"use client";

import { useEffect, useRef, type FocusEvent } from "react";

const idDaLinha = (id: string) => `fila-${id}`;

export const propsDaLinha = (id: string) => ({ id: idDaLinha(id), tabIndex: -1, "data-linha": id });

/**
 * Aprovar, revisar e desfazer tiram do DOM a linha que tem o foco. Ele passa para a linha que voltou à fila,
 * para a vizinha ou, sem nenhuma, para o título. A linha recebe o foco, e não o botão Aprovar dela: um Enter
 * a mais não aprova a tarefa seguinte.
 */
export function useFocoDaFila(ids: string[]) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const focada = useRef<string | null>(null);
  const ordem = useRef(ids);

  useEffect(() => {
    const antes = ordem.current;
    ordem.current = ids;
    const perdida = focada.current;
    if (perdida === null || document.activeElement !== document.body) return;
    const i = antes.indexOf(perdida);
    const alvo = [perdida, ...antes.slice(i + 1), ...antes.slice(0, Math.max(i, 0)).reverse()].find((id) => ids.includes(id));
    (alvo ? document.getElementById(idDaLinha(alvo)) : titulo.current)?.focus();
  });

  return {
    titulo,
    area: {
      onFocus: (e: FocusEvent<HTMLElement>) => {
        focada.current = e.target.closest<HTMLElement>("[data-linha]")?.dataset.linha ?? "";
      },
      onBlur: () => {
        focada.current = null;
      },
    },
  };
}
