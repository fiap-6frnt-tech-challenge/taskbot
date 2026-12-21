"use client";

import { DEFAULT_PREFERENCES, soundsEnabled, type AccessibilityPreferences, type InterfaceMode, type RobotColor } from "@taskbot/domain";
import { AlternadorSegmentado, Avatar, Botao, ControleDeslizante, Mascote, classesDoBotao } from "@taskbot/ui";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { restaurarPadrao, salvarInterface, salvarPreferencias, type Resposta } from "./acoes";
import { tocarExemplo } from "./som";
import { CHAVES_DO_RESPONSAVEL, enderecoDaPrevia, FAIXAS, INTERFACES, LINHAS, porcento, type DadosDaPrevia, type Interface } from "./textos";
import s from "./preferencias.module.css";

export interface PerfilDePreferencias {
  /** Id da criança, ou "responsaveis". */
  id: string;
  nome: string;
  /** Só na criança. */
  crianca?: { cor: RobotColor; modo: InterfaceMode; interface: Interface };
  preferencias: AccessibilityPreferences;
}

export function Preferencias({ perfis, atual, responsavel }: { perfis: PerfilDePreferencias[]; atual: PerfilDePreferencias; responsavel: string }) {
  // A chave recomeça o estado ao trocar de perfil
  return <Formulario key={atual.id} perfis={perfis} atual={atual} responsavel={responsavel} />;
}

function Formulario({ perfis, atual, responsavel }: { perfis: PerfilDePreferencias[]; atual: PerfilDePreferencias; responsavel: string }) {
  const crianca = atual.crianca;
  const [prefs, setPrefs] = useState(atual.preferencias);
  const [interfaceEscolhida, setInterface] = useState<Interface>(crianca?.interface ?? "automatica");
  const [aviso, setAviso] = useState("");
  const [, iniciar] = useTransition();
  const iframe = useRef<HTMLIFrameElement>(null);

  const modo: DadosDaPrevia["modo"] = crianca ? (interfaceEscolhida === "automatica" ? crianca.modo : interfaceEscolhida) : "pais";
  const previa: DadosDaPrevia = { modo, preferencias: prefs };
  // A primeira pintura do iframe sai do endereço; depois, as mudanças vão por mensagem, sem recarregar
  const [endereco] = useState(() => enderecoDaPrevia(previa));

  useEffect(() => {
    iframe.current?.contentWindow?.postMessage({ tipo: "previa", dados: previa }, window.location.origin);
  });

  useEffect(() => {
    const receber = (e: MessageEvent) => {
      if (e.origin === window.location.origin && e.source === iframe.current?.contentWindow && e.data?.tipo === "altura-da-previa" && iframe.current)
        iframe.current.style.height = `${e.data.altura}px`;
    };
    window.addEventListener("message", receber);
    return () => window.removeEventListener("message", receber);
  }, []);

  function gravar(salvar: () => Promise<Resposta>, desfazer: () => void) {
    setAviso("");
    iniciar(async () => {
      const r = await salvar();
      if (r.ok) setAviso("Salvo.");
      else {
        desfazer();
        setAviso(r.erro);
      }
    });
  }

  function mudar<K extends keyof AccessibilityPreferences>(chave: K, valor: AccessibilityPreferences[K]) {
    const antes = prefs;
    setPrefs({ ...antes, [chave]: valor });
    gravar(() => salvarPreferencias(atual.id, { [chave]: valor }), () => setPrefs(antes));
  }

  // A prévia muda ao arrastar; grava quando o valor assenta, e não a cada passo
  const volumeSalvo = useRef(prefs.soundVolume);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  function mudarVolume(valor: number) {
    setPrefs((p) => ({ ...p, soundVolume: valor }));
    clearTimeout(espera.current);
    espera.current = setTimeout(() => {
      const antes = volumeSalvo.current;
      if (valor === antes) return;
      volumeSalvo.current = valor;
      gravar(
        () => salvarPreferencias(atual.id, { soundVolume: valor }),
        () => {
          volumeSalvo.current = antes;
          setPrefs((p) => ({ ...p, soundVolume: antes }));
        },
      );
    }, 400);
  }

  function mudarInterface(valor: Interface) {
    const antes = interfaceEscolhida;
    setInterface(valor);
    gravar(() => salvarInterface(atual.id, valor), () => setInterface(antes));
  }

  function restaurar() {
    const antes = { prefs, interfaceEscolhida };
    setPrefs({ ...DEFAULT_PREFERENCES, ...(crianca ? {} : { complexity: prefs.complexity, soundsEnabled: prefs.soundsEnabled, soundVolume: prefs.soundVolume }) });
    if (crianca) setInterface("automatica");
    gravar(
      () => restaurarPadrao(atual.id),
      () => {
        setPrefs(antes.prefs);
        setInterface(antes.interfaceEscolhida);
      },
    );
  }

  const linhas = LINHAS.filter((l) => crianca || (CHAVES_DO_RESPONSAVEL as readonly string[]).includes(l.chave));
  const titulo = crianca ? `Preferências de ${atual.nome}` : `Preferências de ${responsavel}`;

  return (
    <main className={s.pagina}>
      <header className={s.cabecalho}>
        <div>
          <p className={s.sobrelinha}>Personalização e acessibilidade</p>
          <h1 className={s.titulo}>{titulo}</h1>
        </div>
        <nav aria-label="Preferências de quem" className={s.perfis}>
          {perfis.map((p) => (
            <Link key={p.id} href={`/preferencias?perfil=${p.id}`} className={s.perfil} aria-current={p.id === atual.id ? "page" : undefined} replace scroll={false}>
              {p.crianca ? <Mascote expressao="feliz" tamanho={28} cor={p.crianca.cor} descricao="" /> : <Avatar nome={p.nome} tamanho={28} />}
              {p.crianca ? p.nome : "Responsáveis"}
            </Link>
          ))}
        </nav>
      </header>
      <p className={s.subtitulo}>
        {crianca
          ? `Cada perfil guarda as próprias preferências. Quando ${atual.nome} entra, o app abre do jeito salvo aqui.`
          : "Valem só para você, na área dos pais. Cada responsável guarda as próprias."}
      </p>

      <div className={s.duasColunas}>
        <section className={`cartao ${s.cartao}`} aria-label={titulo}>
          {crianca && (
            <Linha rotulo="Interface" descricao="Por idade, ou fixa">
              <AlternadorSegmentado legenda="Interface" descricao="Por idade, ou fixa" ocultarLegenda opcoes={INTERFACES} valor={interfaceEscolhida} onMudar={mudarInterface} />
            </Linha>
          )}
          {linhas.map((l) => {
            // Com baixo estímulo não há som (ADR-002): Sons fica travado em Desligados e volta à escolha quando ele desliga
            const travado = l.chave === "soundsEnabled" && prefs.lowStimulus;
            const descricao = travado ? "Desligados enquanto o baixo estímulo estiver ligado" : l.descricao;
            return (
              <Linha key={l.chave} rotulo={l.rotulo} descricao={descricao}>
                <AlternadorSegmentado
                  legenda={l.rotulo}
                  descricao={descricao}
                  ocultarLegenda
                  desabilitado={travado}
                  opcoes={l.opcoes.map((o) => ({ valor: String(o.valor), rotulo: o.rotulo }))}
                  valor={travado ? "false" : String(prefs[l.chave])}
                  onMudar={(v) => mudar(l.chave, (l.opcoes.find((o) => String(o.valor) === v)?.valor ?? prefs[l.chave]) as never)}
                />
              </Linha>
            );
          })}
          {crianca && (
            <div className={s.volume}>
              <ControleDeslizante
                rotulo="Volume do app"
                descricao="Separado do volume do aparelho"
                min={0}
                max={100}
                step={10}
                valor={Math.round(prefs.soundVolume * 100)}
                formatar={(v) => porcento(v / 100)}
                disabled={prefs.lowStimulus}
                onChange={(e) => mudarVolume(Number(e.currentTarget.value) / 100)}
              />
              <Botao estilo="neutro" tamanho="mini" disabled={!soundsEnabled(prefs)} onClick={() => tocarExemplo(prefs.soundVolume)}>
                Ouvir exemplo
              </Botao>
            </div>
          )}
          <div className={s.acoes}>
            <Botao estilo="neutro" onClick={restaurar}>
              Restaurar padrão
            </Botao>
            <a href={enderecoDaPrevia(previa)} target="_blank" rel="noopener" className={classesDoBotao("suave")}>
              {crianca ? `Ver como ${atual.nome} vê` : "Ver em tela cheia"}
            </a>
          </div>
          <p role="status" className={s.aviso}>
            {aviso}
          </p>
        </section>

        <div className={s.lateral}>
          <section className={`cartao ${s.cartao}`} aria-labelledby="como-fica">
            <h2 id="como-fica" className={s.tituloDoCartao}>
              Como fica
            </h2>
            <iframe ref={iframe} src={endereco} title={crianca ? `Prévia: o Meu dia de ${atual.nome}` : "Prévia: a área dos pais"} className={s.moldura} />
          </section>
          {crianca && (
            <section className={`cartao ${s.cartao}`} aria-labelledby="interface-escolhida">
              <h2 id="interface-escolhida" className={s.tituloDoCartao}>
                Interface escolhida
              </h2>
              <ul className={s.faixas}>
                {(["atelie", "laboratorio"] as const).map((m) => (
                  <li key={m} className={s.faixa} aria-current={m === modo ? "true" : undefined}>
                    <span className={s.faixaTitulo}>
                      {FAIXAS[m].titulo}
                      {m === modo && <span className={s.oculto}> (a de {atual.nome})</span>}
                    </span>
                    <span className={s.faixaTexto}>{FAIXAS[m].texto}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}

/** Texto à esquerda e controle à direita; o leitor de tela lê a legenda do próprio grupo. */
function Linha({ rotulo, descricao, children }: { rotulo: string; descricao: string; children: React.ReactNode }) {
  return (
    <div className={s.linha}>
      <p className={s.textoDaLinha} aria-hidden="true">
        <span className={s.rotulo}>{rotulo}</span>
        <span className={s.descricao}>{descricao}</span>
      </p>
      {children}
    </div>
  );
}
