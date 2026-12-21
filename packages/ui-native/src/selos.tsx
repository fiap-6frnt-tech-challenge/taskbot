import { useEffect, useRef } from "react";
import { Animated, Easing, Platform, StyleSheet, View } from "react-native";
import { animations, pillRadius, radius, spacing, type SemanticColors, type SkillColorKey } from "@taskbot/design-tokens";
import { Icone, type NomeIcone } from "./icone";
import { useCoresDeHabilidade, usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";
import type { StatusTarefa } from "@taskbot/ui/rotina";
import { useEstilos } from "./espacamento";

export type TomDoSelo = "neutro" | "marca" | "feito" | "aguardando" | "ajuda" | "peca";

// Os mesmos símbolos, textos e tons do SeloStatus da web
const SELOS: Record<StatusTarefa, { texto: string; simbolo?: string; tom: TomDoSelo }> = {
  feita: { texto: "Feito", simbolo: "✓", tom: "feito" },
  aguardando: { texto: "Aguardando confirmação", simbolo: "⏳︎", tom: "aguardando" },
  a_fazer: { texto: "A fazer", tom: "neutro" },
  em_andamento: { texto: "Em andamento", simbolo: "▶︎", tom: "marca" },
  pausada: { texto: "Pausada", simbolo: "⏸︎", tom: "neutro" },
  pausada_ajuda: { texto: "Pausada · pediu ajuda", simbolo: "⏸︎", tom: "ajuda" },
  em_revisao: { texto: "Em revisão", simbolo: "↺", tom: "ajuda" },
  adiada: { texto: "Adiada", simbolo: "→", tom: "neutro" },
  cancelada: { texto: "Cancelada", simbolo: "×", tom: "neutro" },
  nao_realizada: { texto: "Não realizada", simbolo: "○", tom: "neutro" },
};

const TONS: Record<TomDoSelo, { fundo: keyof SemanticColors; texto: keyof SemanticColors }> = {
  neutro: { fundo: "superficie2", texto: "textoSuave" },
  marca: { fundo: "marcaSuave", texto: "texto" },
  feito: { fundo: "feitoSuave", texto: "feito" },
  aguardando: { fundo: "aguardandoSuave", texto: "aguardando" },
  ajuda: { fundo: "ajudaSuave", texto: "ajuda" },
  peca: { fundo: "pecaSuave", texto: "peca" },
};

/** Pílula com símbolo e texto. O leitor de tela lê só o texto. */
function Pilula({ tom, simbolo, texto }: { tom: TomDoSelo; simbolo?: string; texto: string }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const { fundo, texto: corDoTexto } = TONS[tom];
  const tipografia = { family: "body", size: 13, weight: modo === "atelie" ? 800 : 600, lineHeight: 1.35 } as const;
  return (
    <View accessible accessibilityLabel={texto} style={[styles.selo, { backgroundColor: cores[fundo], borderRadius: radius[modo].badge }]}>
      {simbolo && (
        <Texto papel={tipografia} cor={corDoTexto}>
          {simbolo}
        </Texto>
      )}
      <Texto papel={tipografia} cor={corDoTexto} style={styles.encolhe}>
        {texto}
      </Texto>
    </View>
  );
}

/** Mesmo nome e props do `Selo` de @taskbot/ui, para estados curtos (ex.: "20 peças", "Combinado"). */
export function Selo({ tom = "neutro", simbolo, children }: { tom?: TomDoSelo; simbolo?: string; children: string }) {
  return <Pilula tom={tom} simbolo={simbolo} texto={children} />;
}

/** `texto` troca o padrão (ex.: "Adiada para sex"). */
export function SeloStatus({ status, texto }: { status: StatusTarefa; texto?: string }) {
  const selo = SELOS[status];
  return <Pilula tom={selo.tom} simbolo={selo.simbolo} texto={texto ?? selo.texto} />;
}

export function SeloDeAjuda() {
  return <Pilula tom="ajuda" texto="Pediu ajuda" />;
}

/** Peças ganhas ("+1 peça"). */
export function SeloPeca({ quantidade }: { quantidade: number }) {
  return <Pilula tom="peca" texto={`+${quantidade} ${quantidade === 1 ? "peça" : "peças"}`} />;
}

const HABILIDADES: Record<SkillColorKey, { nome: string; icone: NomeIcone }> = {
  estudos: { nome: "Estudos", icone: "livro" },
  organizacao: { nome: "Organização", icone: "calendario" },
  autocuidado: { nome: "Autocuidado", icone: "escovaDeDentes" },
  casa: { nome: "Ajudar em casa", icone: "louca" },
};

export function EtiquetaHabilidade({ habilidade }: { habilidade: SkillColorKey }) {
  const styles = useEstilos(estilos);
  const { modo } = usePreferencias();
  const coresDeHabilidade = useCoresDeHabilidade();
  const h = HABILIDADES[habilidade];
  return (
    <View
      accessible
      accessibilityLabel={h.nome}
      style={[styles.etiqueta, { backgroundColor: coresDeHabilidade[habilidade].suave, borderRadius: radius[modo].badge }]}
    >
      <Icone nome={h.icone} tamanho={28} />
      <Texto papel={{ family: "body", size: 14, weight: modo === "atelie" ? 800 : 600, lineHeight: 1.3 }} style={styles.encolhe}>
        {h.nome}
      </Texto>
    </View>
  );
}

export type TipoCarimbo = "enviado" | "concluido" | "aprovado" | "desbloqueado";

const CARIMBOS: Record<TipoCarimbo, { texto: string; contorno: keyof SemanticColors; cor: keyof SemanticColors }> = {
  enviado: { texto: "Enviado", contorno: "aguardando", cor: "texto" },
  concluido: { texto: "Concluído", contorno: "feito", cor: "feito" },
  aprovado: { texto: "Aprovado", contorno: "feito", cor: "feito" },
  desbloqueado: { texto: "Desbloqueado", contorno: "feito", cor: "feito" },
};

const duracaoDoCarimbo = animations.carimbo.durationMs as { atelie: number; laboratorio: number };

/** Cai e assenta ao aparecer (escala 1,6 → 1); parado no baixo estímulo. Sem rotação. */
export function Carimbo({ tipo }: { tipo: TipoCarimbo }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo, animar } = usePreferencias();
  const atelie = modo === "atelie";
  const queda = useRef(new Animated.Value(animar ? 0 : 1)).current;
  const carimbo = CARIMBOS[tipo];

  useEffect(() => {
    if (!animar) {
      queda.setValue(1);
      return;
    }
    Animated.timing(queda, {
      toValue: 1,
      duration: atelie ? duracaoDoCarimbo.atelie : duracaoDoCarimbo.laboratorio,
      easing: Easing.bezier(0.2, 0.8, 0.2, 1),
      useNativeDriver: Platform.OS !== "web",
    }).start();
  }, [animar, atelie, queda]);

  return (
    <Animated.View
      accessible
      accessibilityLabel={carimbo.texto}
      style={[
        styles.carimbo,
        {
          paddingHorizontal: atelie ? spacing[3] : spacing[2],
          borderWidth: atelie ? 4 : 3,
          // Ateliê: raio de 14 px, sem token (DESIGN.md, seção 9)
          borderRadius: atelie ? 14 : radius[modo].button,
          borderColor: cores[carimbo.contorno],
          backgroundColor: cores.superficie,
          opacity: queda,
          transform: [{ scale: queda.interpolate({ inputRange: [0, 1], outputRange: [1.6, 1] }) }],
        },
      ]}
    >
      <Texto
        papel={
          atelie
            ? { family: "title", size: 18, weight: 800, lineHeight: 1.22, letterSpacing: 0.14 }
            : { family: "title", size: 13, weight: 700, lineHeight: 1.25, letterSpacing: 0.16 }
        }
        cor={carimbo.cor}
        style={styles.maiusculas}
      >
        {carimbo.texto}
      </Texto>
    </Animated.View>
  );
}

/**
 * Uma pílula por etapa: feitas cheias, a atual com contorno e as próximas no trilho.
 * O texto "Passo 3 de 5" fica na tela que usa a barra; aqui ele só vai para o leitor de tela.
 */
export function BarraDeEtapas({ feitas, total, habilidade = "estudos" }: { feitas: number; total: number; habilidade?: SkillColorKey }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const forte = useCoresDeHabilidade()[habilidade].forte;
  const atual = Math.min(feitas + 1, total);
  const rotulo = feitas >= total ? `Todas as ${total} etapas feitas` : `Passo ${atual} de ${total}`;
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={rotulo}
      accessibilityValue={{ min: 0, max: total, now: Math.min(feitas, total) }}
      style={styles.etapas}
    >
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.etapa,
            { height: modo === "atelie" ? spacing[4] : spacing[2], backgroundColor: i < feitas ? forte : cores.trilho },
            i === feitas && { flexGrow: 1.075, borderWidth: 2.5, borderColor: forte },
          ]}
        />
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  selo: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: spacing[1],
    paddingVertical: 3,
    paddingHorizontal: spacing[2] + 2,
    maxWidth: "100%",
  },
  etiqueta: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 7,
    minHeight: 36,
    paddingTop: spacing[1],
    paddingRight: spacing[3] + 2,
    paddingBottom: spacing[1],
    paddingLeft: 5,
    maxWidth: "100%",
  },
  encolhe: { flexShrink: 1 },
  carimbo: { alignSelf: "flex-start", paddingVertical: 1 },
  maiusculas: { textTransform: "uppercase" },
  etapas: { flexDirection: "row", gap: 6 },
  etapa: { flexGrow: 1, flexBasis: 0, borderRadius: pillRadius },
});

