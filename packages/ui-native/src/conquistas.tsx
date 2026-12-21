import { useId, useMemo } from "react";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Path, Pattern, Rect, Stop, SvgXml } from "react-native-svg";
import { radius, spacing, type UiMode } from "@taskbot/design-tokens";
import {
  HABILIDADES_DO_ROBO, ICONES_DAS_PECAS, NOMES_DOS_NIVEIS, numeroDaPatente, PECAS_RARAS,
  textoDaPeca, TITULOS_DAS_PATENTES, type PaginaDoManualProps, type PatenteProps, type PecaRaraProps,
  type SeloDeFamiliaProps, type VitrineDoRoboProps,
} from "@taskbot/ui/conquistas";
import { desenhoDoRobo, type RoboMontadoProps } from "@taskbot/ui/mascote";
import { comAlfa } from "./cores";
import { Flutuante } from "./flutuante";
import { Icone } from "./icone";
import { useCoresDeHabilidade, usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

const modoDaCrianca = (modo: UiMode) => (modo === "atelie" ? "atelie" : "laboratorio");

/** Figma, Fundos: alto contraste e baixo estímulo tiram a aurora e o pontilhado. */
function useEnfeite() {
  const { contraste, baixoEstimulo } = usePreferencias();
  return contraste !== "alto" && !baixoEstimulo;
}

export function RoboMontado({ estagio, raras, cor, tamanho = 150, descricao, flutuar = false }: RoboMontadoProps) {
  const xml = useMemo(() => {
    const { viewBox, svg } = desenhoDoRobo({ estagio, ...(raras ? { raras } : {}), ...(cor ? { cor } : {}) });
    return `<svg viewBox="${viewBox}" fill="none">${svg}</svg>`;
  }, [estagio, raras, cor]);
  const alto = Math.round((tamanho * 166) / 150);
  return (
    <Flutuante ativo={flutuar}>
      <View accessible accessibilityRole="image" accessibilityLabel={descricao} style={{ width: tamanho, height: alto }}>
        <SvgXml xml={xml} width={tamanho} height={alto} />
      </View>
    </Flutuante>
  );
}

/** Figma: Vitrine do robô. O robô montado e uma linha por peça, com 4 pontos de nível. */
export function VitrineDoRobo({ legenda, pecas, robo, style }: VitrineDoRoboProps & { style?: StyleProp<ViewStyle> }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const habilidades = useCoresDeHabilidade();
  const { modo } = usePreferencias();
  const atelie = modo === "atelie";
  return (
    <View style={[styles.vitrine, { backgroundColor: cores.superficie, borderColor: cores.borda, borderRadius: radius[modo].card }, style]}>
      <View style={[styles.moldura, atelie
        ? { backgroundColor: cores.superficie2, borderRadius: radius.atelie.card }
        : { borderWidth: 1, borderStyle: "dashed", borderColor: cores.borda, borderRadius: radius.laboratorio.card }]}>
        {robo}
        <Texto papel="titulo2" style={styles.centro}>{legenda}</Texto>
      </View>
      <View style={styles.pecas}>
        {pecas.map(({ habilidade, nivel }) => {
          const texto = textoDaPeca(habilidade, nivel, modoDaCrianca(modo));
          return (
            <View key={habilidade} accessible accessibilityLabel={`${texto}, nível ${nivel} de 4`} style={styles.peca}>
              <Icone nome={ICONES_DAS_PECAS[habilidade]} tamanho={40} />
              <View style={styles.flex}>
                <Texto papel="corpoForte">{texto}</Texto>
                <View style={styles.pontos}>
                  {[1, 2, 3, 4].map((n) => (
                    <View key={n} style={[styles.ponto, { backgroundColor: n <= nivel ? habilidades[habilidade].forte : cores.trilho }]} />
                  ))}
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

/** Figma: Patente de inventor (Ateliê). Borda na cor da habilidade e selo-estrela; bloqueada, tracejado com cadeado. */
export function Patente(props: PatenteProps & { style?: StyleProp<ViewStyle> }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const habilidades = useCoresDeHabilidade();
  if (props.estado === "bloqueada") {
    return (
      <View accessible accessibilityLabel="Patente secreta. Continue montando seu robô"
        style={[styles.patente, { borderWidth: 2, borderStyle: "dashed", borderColor: cores.borda }, props.style]}>
        <View style={styles.iconeDaPatente}><Icone nome="cadeado" tamanho={58} /></View>
        <Texto papel="sobrelinha" cor="textoSuave">PATENTE Nº ???</Texto>
        <Texto papel="titulo2" cor="textoSuave">Patente secreta</Texto>
        <Texto papel="legenda" cor="textoSuave">Continue montando seu robô</Texto>
      </View>
    );
  }
  const { habilidade, nivel, numero, assinatura } = props;
  const titulo = TITULOS_DAS_PATENTES[habilidade][nivel];
  return (
    <View accessible accessibilityLabel={`Patente ${numeroDaPatente(numero)}: ${titulo}. ${assinatura}`}
      style={[styles.patente, { borderWidth: 3, borderColor: habilidades[habilidade].forte, backgroundColor: cores.superficie }, props.style]}>
      <View style={styles.iconeDaPatente}><Icone nome={ICONES_DAS_PECAS[habilidade]} tamanho={58} /></View>
      <Texto papel="sobrelinha" cor="textoSuave">PATENTE {numeroDaPatente(numero).toUpperCase()}</Texto>
      <Texto papel="titulo2">{titulo}</Texto>
      <Texto papel="legenda" cor="textoSuave">{assinatura}</Texto>
      <View style={styles.estrela}><Icone nome="estrela" tamanho={38} /></View>
    </View>
  );
}

const PAGINA = { family: "title", size: 15, weight: 500, lineHeight: 1.2 } as const;

/** Figma: Manual técnico (Laboratório). Planta em grade de 12 px; bloqueada, tracejado sem fundo. */
export function PaginaDoManual({ habilidade, nivel, aberta, style }: PaginaDoManualProps & { style?: StyleProp<ViewStyle> }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const enfeite = useEnfeite();
  const grade = `grade-${useId().replace(/:/g, "")}`;
  const etiqueta = `MANUAL · ${HABILIDADES_DO_ROBO[habilidade].toUpperCase()} · NV ${nivel}`;
  const titulo = aberta ? NOMES_DOS_NIVEIS[habilidade][nivel] : "Página bloqueada";
  return (
    <View accessible accessibilityLabel={`Manual · ${HABILIDADES_DO_ROBO[habilidade]} · Nv ${nivel}: ${titulo}`}
      style={[styles.pagina, { borderColor: cores.borda }, aberta ? { backgroundColor: cores.superficie } : { borderStyle: "dashed" }, style]}>
      <View style={[styles.planta, aberta && { backgroundColor: cores.marcaSuave }]}>
        {enfeite && <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <Pattern id={grade} width={12} height={12} patternUnits="userSpaceOnUse">
              <Path d="M12 0V12M0 12H12" stroke={comAlfa(cores.marca, 0.12)} strokeWidth={1} />
            </Pattern>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${grade})`} />
        </Svg>}
        <Icone nome={aberta ? ICONES_DAS_PECAS[habilidade] : "cadeado"} tamanho={70} />
      </View>
      <Texto papel="etiqueta" cor="textoSuave">{etiqueta}</Texto>
      <Texto papel={PAGINA} cor={aberta ? "texto" : "textoSuave"}>{titulo}</Texto>
    </View>
  );
}

/** Figma: Peça rara. Fundo em degradê aurora (lavanda → aqua → rosa); bloqueada, tracejado e cadeado. */
export function PecaRara({ peca, ganha, style }: PecaRaraProps & { style?: StyleProp<ViewStyle> }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const habilidades = useCoresDeHabilidade();
  const { modo } = usePreferencias();
  const enfeite = useEnfeite();
  const atelie = modo === "atelie";
  const aurora = `aurora-${useId().replace(/:/g, "")}`;
  const { nome, criterio, icone } = PECAS_RARAS[peca];
  return (
    <View accessible accessibilityLabel={`Peça rara${ganha ? "" : " ainda por ganhar"}: ${nome}. ${criterio}`}
      style={[styles.rara, { borderColor: cores.borda, borderRadius: atelie ? 16 : 10 }, ganha && !enfeite && { backgroundColor: cores.marcaSuave }, !ganha && styles.guardada, style]}>
      {ganha && enfeite && (
        <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
          <Defs>
            <LinearGradient id={aurora} x1="0" y1="0" x2="0.35" y2="1">
              <Stop offset="0" stopColor={habilidades.estudos.suave} />
              <Stop offset="0.39" stopColor={habilidades.organizacao.suave} />
              <Stop offset="0.71" stopColor={habilidades.autocuidado.suave} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" fill={`url(#${aurora})`} />
        </Svg>
      )}
      <Icone nome={ganha ? icone : "cadeado"} tamanho={48} />
      <View style={styles.flex}>
        <Texto papel={atelie ? "titulo2" : PAGINA}>{nome}</Texto>
        <Texto papel="legenda" cor="textoSuave">{criterio}</Texto>
      </View>
    </View>
  );
}

/** Figma: Selo de família. Conquista coletiva, sem comparar irmãos: anel tracejado rosa. */
export function SeloDeFamilia({ titulo, descricao, ganho, style }: SeloDeFamiliaProps & { style?: StyleProp<ViewStyle> }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const rosa = useCoresDeHabilidade().autocuidado;
  return (
    <View accessible accessibilityLabel={`Selo de família${ganho ? "" : " ainda por ganhar"}: ${titulo}${descricao ? `. ${descricao}` : ""}`}
      style={[styles.selo, style]}>
      <View style={[styles.anel, ganho ? { borderColor: rosa.forte, backgroundColor: rosa.suave } : { borderColor: cores.borda }]}>
        <Icone nome={ganho ? "familia" : "cadeado"} tamanho={58} />
      </View>
      <Texto papel="corpoForte" style={styles.centro}>{titulo}</Texto>
      {descricao && <Texto papel="legenda" cor="textoSuave" style={styles.centro}>{descricao}</Texto>}
    </View>
  );
}

const estilos = StyleSheet.create({
  vitrine: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: spacing[5], padding: spacing[5], borderWidth: 1 },
  moldura: { alignItems: "center", gap: 6, padding: 14, flexGrow: 1, flexBasis: 180 },
  pecas: { flexGrow: 999, flexBasis: 240, gap: 10 },
  peca: { flexDirection: "row", alignItems: "center", gap: 10 },
  pontos: { flexDirection: "row", gap: 5, marginTop: 4 },
  ponto: { width: 21, height: 9, borderRadius: 4 },
  flex: { flex: 1, minWidth: 0 },
  centro: { textAlign: "center" },
  patente: { width: 260, maxWidth: "100%", minHeight: 102, paddingLeft: 80, paddingRight: 50, paddingVertical: 14, gap: 2, borderRadius: 20 },
  iconeDaPatente: { position: "absolute", left: 10, top: 11 },
  estrela: { position: "absolute", right: 13, bottom: 14 },
  pagina: { width: 250, maxWidth: "100%", padding: 14, gap: spacing[2], borderWidth: 1, borderRadius: 12 },
  planta: { height: 104, borderRadius: 8, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  rara: { flexDirection: "row", alignItems: "center", gap: 11, paddingLeft: 11, paddingRight: 14, paddingVertical: 11, borderWidth: 1, overflow: "hidden" },
  guardada: { borderStyle: "dashed", opacity: 0.85 },
  selo: { width: 150, alignItems: "center", gap: 5 },
  anel: { width: 102, height: 102, borderRadius: 51, borderWidth: 3, borderStyle: "dashed", alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
