"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Botao, CampoDePin, classesDoBotao, Logo, Mascote } from "@taskbot/ui";
import type { PerfilDoAparelho } from "@/infra/crianca";
import { entrarComoCrianca, type EstadoDoPin } from "./acoes-da-crianca";
import s from "./crianca.module.css";

const TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Figma: Acesso · PIN da criança, com o Campo de PIN e o teclado numérico. Funciona também pelo teclado do computador. */
export function TelaPin({ perfil }: { perfil: PerfilDoAparelho }) {
  const [estado, acao, enviando] = useActionState<EstadoDoPin, FormData>(entrarComoCrianca, {});
  const [pin, setPin] = useState("");
  const formulario = useRef<HTMLFormElement>(null);

  // Quatro números enviam sozinhos; uma resposta com erro limpa o campo para tentar de novo
  useEffect(() => {
    if (pin.length === 4 && !enviando) formulario.current?.requestSubmit();
  }, [pin, enviando]);
  const [ultimo, setUltimo] = useState(estado);
  if (estado !== ultimo) {
    setUltimo(estado);
    if (estado.erro) setPin("");
  }

  // Durante o envio as teclas não fazem nada, mas seguem habilitadas: desabilitar tiraria o foco de quem usa o teclado
  const digitar = (tecla: string) => !enviando && setPin((atual) => (atual + tecla).slice(0, 4));
  const apagar = () => !enviando && setPin((atual) => atual.slice(0, -1));
  return (
    <main className={s.tela} data-modo={perfil.modo}>
      <header className={s.topo}>
        <Logo altura={52} />
        <Link href="/quem-vai-usar" className={classesDoBotao("neutro")}>
          ← Trocar perfil
        </Link>
      </header>
      <div className={s.centro}>
        <Mascote expressao="feliz" tamanho={150} cor={perfil.cor} descricao="" />
        <h1 className={s.tituloDoPin}>Oi, {perfil.nome}! Digite seu PIN</h1>
        <form
          ref={formulario}
          action={acao}
          className={s.formulario}
          aria-busy={enviando || undefined}
          onKeyDown={(e) => {
            // Com o foco no teclado da tela, os números e o Backspace do computador também valem
            if (e.target instanceof HTMLInputElement) return;
            if (/^\d$/.test(e.key)) digitar(e.key);
            else if (e.key === "Backspace") apagar();
          }}
        >
          <input type="hidden" name="crianca" value={perfil.id} />
          <CampoDePin rotulo="Seu PIN" rotuloOculto name="pin" valor={pin} onMudar={(v) => !enviando && setPin(v)} erro={estado.erro} autoFocus />
          <div className={s.teclado} role="group" aria-label="Teclado numérico">
            {TECLAS.map((t) => (
              <Botao key={t} estilo="neutro" className={s.tecla} onClick={() => digitar(t)} aria-disabled={enviando || undefined}>
                {t}
              </Botao>
            ))}
            <span />
            <Botao estilo="neutro" className={s.tecla} onClick={() => digitar("0")} aria-disabled={enviando || undefined}>
              0
            </Botao>
            <Botao estilo="suave" className={s.tecla} onClick={apagar} aria-disabled={enviando || undefined} aria-label="Apagar">
              ⌫
            </Botao>
          </div>
        </form>
        <p className={s.texto}>Esqueceu? Chame um responsável: ele troca o PIN na área da família.</p>
      </div>
    </main>
  );
}
