import { ActivityIndicator, Pressable, StyleSheet, View, type PressableProps } from "react-native";
import { buttonHeights, minTouchTarget, radius, spacing } from "@taskbot/design-tokens";
import { usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";

export type EstiloBotao = "primario" | "suave" | "fantasma" | "neutro";
export type TamanhoBotao = "mini" | "padrao" | "grande";

export interface BotaoProps extends Omit<PressableProps, "children"> {
  estilo?: EstiloBotao;
  tamanho?: TamanhoBotao;
  /** Mantém o rótulo, mostra o giro e ignora toques. */
  carregando?: boolean;
  children: string;
}

/** Mesmo nome e props do `Botao` de @taskbot/ui. */
export function Botao({ estilo = "primario", tamanho = "padrao", carregando = false, disabled, onPress, children, ...props }: BotaoProps) {
  const cores = useTokens();
  const { modo } = usePreferencias();
  const altura = buttonHeights[tamanho];
  const fundo = { primario: cores.marca, suave: cores.marcaSuave, fantasma: "transparent", neutro: cores.superficie }[estilo];
  const corTexto = estilo === "primario" ? "sobreMarca" : estilo === "fantasma" ? "marca" : "texto";
  // Mini tem 38 px; o hitSlop completa a área de toque até 48 px
  const folga = Math.max(0, (minTouchTarget - altura) / 2);

  return (
    <Pressable
      {...props}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: carregando }}
      disabled={disabled}
      onPress={carregando ? undefined : onPress}
      hitSlop={folga}
      style={({ pressed }) => [
        styles.botao,
        {
          minHeight: altura,
          backgroundColor: fundo,
          borderColor: estilo === "neutro" ? cores.borda : "transparent",
          borderRadius: tamanho === "grande" ? radius[modo].buttonLarge : radius[modo].button,
          paddingHorizontal: tamanho === "mini" ? spacing[3] : tamanho === "grande" ? spacing[8] : spacing[5],
          opacity: disabled ? 0.45 : 1,
          transform: [{ translateY: pressed && !disabled ? 2 : 0 }],
        },
      ]}
    >
      <View style={styles.conteudo}>
        {carregando && <ActivityIndicator color={cores[corTexto]} />}
        <Texto papel={tamanho === "grande" ? "botaoGrande" : "botao"} cor={corTexto}>
          {children}
        </Texto>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  botao: { alignSelf: "flex-start", alignItems: "center", justifyContent: "center", borderWidth: 2, minWidth: minTouchTarget },
  conteudo: { flexDirection: "row", alignItems: "center", gap: spacing[2] },
});
