"use client";

import { fontScaleSteps } from "@taskbot/design-tokens";
import { useEffect, useRef, useState } from "react";
import { resumoDaPrevia, type DadosDaPrevia } from "./textos";
import s from "./preferencias.module.css";

/** Os mesmos atributos dos tokens que a área da criança usa, na raiz do documento do iframe (o rem da fonte vale ali). */
function aplicar(raiz: HTMLElement, { modo, preferencias: p }: DadosDaPrevia) {
  const atributos: Record<string, string | undefined> = {
    modo,
    tema: p.theme === "sistema" ? undefined : p.theme,
    contraste: p.contrast === "alto" ? "alto" : undefined,
    fonte: p.fontFamily === "padrao" ? undefined : p.fontFamily,
    baixoEstimulo: p.lowStimulus ? "true" : undefined,
  };
  for (const [chave, valor] of Object.entries(atributos)) {
    if (valor === undefined) delete raiz.dataset[chave];
    else raiz.dataset[chave] = valor;
  }
  raiz.style.setProperty("--escala-fonte", String(fontScaleSteps[p.fontScale ?? 1]));
}

/** Conteúdo do iframe "Como fica". Recebe as mudanças da tela por postMessage e devolve a própria altura. */
export function Previa({ inicial }: { inicial: DadosDaPrevia }) {
  const [dados, setDados] = useState(inicial);
  const conteudo = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const receber = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.data?.tipo === "previa") setDados(e.data.dados as DadosDaPrevia);
    };
    window.addEventListener("message", receber);
    return () => window.removeEventListener("message", receber);
  }, []);

  useEffect(() => aplicar(document.documentElement, dados), [dados]);

  // A altura vai a cada mudança de tamanho e a cada mensagem: a primeira pode chegar antes de a tela ouvir
  useEffect(() => {
    const el = conteudo.current;
    if (!el || window.parent === window) return;
    const avisar = () => window.parent.postMessage({ tipo: "altura-da-previa", altura: Math.ceil(el.getBoundingClientRect().height) }, window.location.origin);
    const observador = new ResizeObserver(avisar);
    observador.observe(el);
    avisar();
    return () => observador.disconnect();
  }, [dados]);

  const crianca = dados.modo !== "pais";
  return (
    <div ref={conteudo} className={s.previa}>
      <article className={s.previaCartao}>
        <p className={s.sobrelinha}>{crianca ? "Meu dia" : "Fila de confirmação"}</p>
        <p className={s.previaTitulo}>{crianca ? "Arrumar a mochila" : "Aprovar a lição de casa"}</p>
        <p className={s.previaTexto}>{resumoDaPrevia(dados.preferencias, crianca)}</p>
      </article>
    </div>
  );
}
