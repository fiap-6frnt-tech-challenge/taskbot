import type { CSSProperties } from "react";
import {
  HABILIDADES_DO_ROBO, ICONES_DAS_PECAS, NOMES_DOS_NIVEIS, numeroDaPatente, PECAS_RARAS, textoDaPeca, TITULOS_DAS_PATENTES,
  type PaginaDoManualProps, type PatenteProps, type PecaRaraProps, type SeloDeFamiliaProps, type VitrineDoRoboProps,
} from "./conquistas";
import { cx } from "./cx";
import { Icone } from "./icone";
import { desenhoDoRobo, type RoboMontadoProps } from "./mascote";
import { corDaHabilidade } from "./selos";
import s from "./cartoes-de-conquista.module.css";
import iconeS from "./icone.module.css";

export function RoboMontado({ estagio, raras, cor, tamanho = 150, descricao, flutuar = false }: RoboMontadoProps) {
  const robo = desenhoDoRobo({ estagio, ...(raras ? { raras } : {}), ...(cor ? { cor } : {}) });
  return <svg role="img" aria-label={descricao} viewBox={robo.viewBox} fill="none" width={tamanho} className={cx(s.robo, flutuar && iconeS.flutuar)} dangerouslySetInnerHTML={{ __html: robo.svg }} />;
}

/**
 * Figma: Vitrine do robô. O robô montado e uma linha por peça, com 4 pontos de nível. O texto
 * da peça segue o `data-modo` mais próximo: estágio no Ateliê, "Nv 4 · Avançado" fora dele.
 */
export function VitrineDoRobo({ legenda, pecas, robo }: VitrineDoRoboProps) {
  return (
    <section className={s.vitrine}>
      <div className={s.moldura}>
        {robo}
        <p className={s.legenda}>{legenda}</p>
      </div>
      <ul className={s.pecas}>
        {pecas.map(({ habilidade, nivel }) => (
          <li key={habilidade} className={s.peca} style={corDaHabilidade(habilidade)}>
            <Icone nome={ICONES_DAS_PECAS[habilidade]} tamanho={40} />
            <span>
              <span className={cx(s.nomeDaPeca, s.soAtelie)}>{textoDaPeca(habilidade, nivel, "atelie")}</span>
              <span className={cx(s.nomeDaPeca, s.foraDoAtelie)}>{textoDaPeca(habilidade, nivel, "laboratorio")}</span>
              <span className={s.pontos} role="img" aria-label={`nível ${nivel} de 4`}>
                {[1, 2, 3, 4].map((n) => <span key={n} className={cx(s.ponto, n <= nivel && s.cheio)} />)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Figma: Patente de inventor (Ateliê). Borda na cor da habilidade e selo-estrela; bloqueada, tracejado com cadeado. */
export function Patente(props: PatenteProps) {
  if (props.estado === "bloqueada") {
    return (
      <article className={cx(s.patente, s.bloqueada)} aria-label="Patente secreta. Continue montando seu robô">
        <Icone nome="cadeado" tamanho={58} className={s.iconeDaPatente} />
        <p className={s.sobrelinha}>Patente Nº ???</p>
        <p className={s.tituloDaPatente}>Patente secreta</p>
        <p className={s.assinatura}>Continue montando seu robô</p>
      </article>
    );
  }
  const { habilidade, nivel, numero, assinatura } = props;
  const titulo = TITULOS_DAS_PATENTES[habilidade][nivel];
  return (
    <article className={s.patente} style={corDaHabilidade(habilidade)} aria-label={`Patente ${numeroDaPatente(numero)}: ${titulo}. ${assinatura}`}>
      <Icone nome={ICONES_DAS_PECAS[habilidade]} tamanho={58} className={s.iconeDaPatente} />
      <p className={s.sobrelinha}>Patente {numeroDaPatente(numero)}</p>
      <p className={s.tituloDaPatente}>{titulo}</p>
      <p className={s.assinatura}>{assinatura}</p>
      <Icone nome="estrela" tamanho={38} className={s.estrela} />
    </article>
  );
}

/** Figma: Manual técnico (Laboratório). Planta em grade de 12 px; bloqueada, tracejado sem fundo. */
export function PaginaDoManual({ habilidade, nivel, aberta }: PaginaDoManualProps) {
  const titulo = aberta ? NOMES_DOS_NIVEIS[habilidade][nivel] : "Página bloqueada";
  return (
    <article className={cx(s.pagina, !aberta && s.bloqueada)} aria-label={`Manual · ${HABILIDADES_DO_ROBO[habilidade]} · Nv ${nivel}: ${titulo}`}>
      <div className={s.planta}>
        <Icone nome={aberta ? ICONES_DAS_PECAS[habilidade] : "cadeado"} tamanho={70} />
      </div>
      <p className={s.etiqueta}>Manual · {HABILIDADES_DO_ROBO[habilidade]} · Nv {nivel}</p>
      <p className={s.tituloDaPagina}>{titulo}</p>
    </article>
  );
}

/** Figma: Peça rara. Fundo em degradê aurora (lavanda → aqua → rosa); bloqueada, tracejado e cadeado. */
export function PecaRara({ peca, ganha }: PecaRaraProps) {
  const { nome, criterio, icone } = PECAS_RARAS[peca];
  return (
    <article className={cx(s.rara, !ganha && s.guardada)} aria-label={`Peça rara${ganha ? "" : " ainda por ganhar"}: ${nome}. ${criterio}`}>
      <Icone nome={ganha ? icone : "cadeado"} tamanho={48} />
      <span>
        <span className={s.nomeDaRara}>{nome}</span>
        <span className={s.criterio}>{criterio}</span>
      </span>
    </article>
  );
}

/** Figma: Selo de família. Conquista coletiva, sem comparar irmãos: anel tracejado rosa. */
export function SeloDeFamilia({ titulo, descricao, ganho }: SeloDeFamiliaProps) {
  return (
    <article className={s.selo} aria-label={`Selo de família${ganho ? "" : " ainda por ganhar"}: ${titulo}${descricao ? `. ${descricao}` : ""}`}>
      <span className={cx(s.anel, ganho && s.ganho)} style={{ "--habilidade": "var(--habilidade-autocuidado-forte)" } as CSSProperties}>
        <Icone nome={ganho ? "familia" : "cadeado"} tamanho={58} />
      </span>
      <span className={s.tituloDoSelo}>{titulo}</span>
      {descricao && <span className={s.criterio}>{descricao}</span>}
    </article>
  );
}
