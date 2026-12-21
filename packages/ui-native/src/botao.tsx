import { createContext, useContext, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { buttonHeights, minTouchTarget, radius, spacing, type TypeStyle, type UiMode } from "@taskbot/design-tokens";
import { Giro } from "./carregando";
import { fundoPressionado, sombra, useAnelDeFoco } from "./estilos";
import { TamanhoDoIcone } from "./icone";
import { usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

export type EstiloBotao = "primario" | "suave" | "fantasma" | "neutro";
export type TamanhoBotao = "mini" | "padrao" | "grande";

export interface BotaoProps extends Omit<PressableProps, "children" | "style"> {
  estilo?: EstiloBotao;
  tamanho?: TamanhoBotao;
  /** Ícone antes do rótulo (ex.: `<Icone nome="check" />`); fica com 24 px (28 px no Grande). */
  icone?: ReactNode;
  /** Troca o ícone pelo giro e ignora toques. Use o verbo no gerúndio ("Salvando…"). */
  carregando?: boolean;
  /** Rótulo. Texto vira `Texto` com a fonte do botão da área. */
  children: ReactNode;
  /** O botão ocupa a largura do texto; `{ alignSelf: "stretch" }` estica. */
  style?: StyleProp<ViewStyle>;
}

/** O app liga aqui o clique mecânico dos botões, que segue os sons da criança. Sem provedor, nada toca. */
export const SomDoToque = createContext<(() => void) | undefined>(undefined);

/** Quem contém os botões pode esticá-los (o diálogo empilha as ações no celular). */
export const BotaoCheio = createContext(false);

/** DESIGN.md, seções 2 e 4: o Ateliê usa a fonte de título; o Laboratório e os pais, a do corpo. */
const FONTE: Record<UiMode, { family: TypeStyle["family"]; weight: number; tamanhos: Record<TamanhoBotao, number> }> = {
  atelie: { family: "title", weight: 800, tamanhos: { mini: 15, padrao: 17, grande: 22 } },
  laboratorio: { family: "body", weight: 700, tamanhos: { mini: 14, padrao: 16, grande: 20 } },
  pais: { family: "body", weight: 600, tamanhos: { mini: 14, padrao: 16, grande: 20 } },
};

/** Padding vertical e horizontal do Figma (o vertical só aparece quando o texto cresce). */
const PADDING: Record<TamanhoBotao, [number, number]> = {
  mini: [spacing[1], spacing[3]],
  padrao: [spacing[2] + 2, spacing[4] + 2],
  grande: [spacing[2] + 2, spacing[6] + 2],
};

/**
 * Mesmo nome e props do `Botao` de @taskbot/ui. Fonte, raio e degrau seguem o modo do provedor.
 * O Mini tem 38 px e o `hitSlop` completa a área de toque até 48 px. Desabilitado: 45%, sem
 * sombra e com o motivo por perto.
 */
export function Botao({
  estilo = "primario",
  tamanho = "padrao",
  icone,
  carregando = false,
  disabled,
  onPress,
  children,
  style,
  ...props
}: BotaoProps) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo, contraste } = usePreferencias();
  const foco = useAnelDeFoco(cores);
  const cheio = useContext(BotaoCheio);
  const somDoToque = useContext(SomDoToque);
  const desabilitado = !!disabled;
  const altura = buttonHeights[tamanho];
  const folga = Math.max(0, (minTouchTarget - altura) / 2);
  const fonte = FONTE[modo];
  const [paddingVertical, paddingHorizontal] = PADDING[tamanho];

  const fundo = { primario: cores.marca, suave: cores.marcaSuave, fantasma: "transparent", neutro: cores.superficie2 }[estilo];
  const borda = {
    primario: "transparent",
    suave: cores.marca,
    fantasma: cores.borda,
    // Alto contraste: a superfície some no fundo, então o Neutro ganha contorno
    neutro: contraste === "alto" ? cores.borda : "transparent",
  }[estilo];
  const corDoTexto = estilo === "primario" ? cores.sobreMarca : cores.texto;
  const degrau = estilo === "primario" && modo === "atelie" && !desabilitado;
  const lado = tamanho === "grande" ? 28 : 24;

  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      aria-disabled={desabilitado || carregando}
      aria-busy={carregando}
      disabled={desabilitado}
      onPress={carregando || !onPress ? undefined : (evento) => {
        somDoToque?.();
        onPress(evento);
      }}
      onFocus={foco.onFocus}
      onBlur={foco.onBlur}
      hitSlop={folga > 0 ? { top: folga, bottom: folga } : undefined}
      style={({ pressed }) => [
        styles.botao,
        {
          alignSelf: cheio ? "stretch" : "flex-start",
          minHeight: altura,
          paddingVertical,
          paddingHorizontal,
          backgroundColor: pressed && !desabilitado && !carregando ? fundoPressionado(fundo, cores) : fundo,
          borderColor: borda,
          borderRadius: tamanho === "grande" ? radius[modo].buttonLarge : radius[modo].button,
          opacity: desabilitado ? 0.45 : 1,
        },
        degrau && { boxShadow: sombra("degrauBotao", cores) },
        foco.estilo,
        style,
      ]}
    >
      <View style={styles.conteudo}>
        {carregando ? (
          <Giro cor={corDoTexto} tamanho={lado} />
        ) : (
          icone && <TamanhoDoIcone.Provider value={lado}>{icone}</TamanhoDoIcone.Provider>
        )}
        {typeof children === "string" || typeof children === "number" ? (
          <Texto
            papel={{ family: fonte.family, size: fonte.tamanhos[tamanho], weight: fonte.weight, lineHeight: 1.2 }}
            style={[styles.rotulo, { color: corDoTexto }]}
          >
            {children}
          </Texto>
        ) : (
          children
        )}
      </View>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  botao: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: minTouchTarget,
    borderWidth: 2,
  },
  conteudo: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing[2], flexShrink: 1 },
  // Quebra linha em vez de cortar quando a fonte do sistema está no máximo
  rotulo: { textAlign: "center", flexShrink: 1 },
});
