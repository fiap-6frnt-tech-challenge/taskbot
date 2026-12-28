import { useState } from "react";
import { StyleSheet, TextInput, View, type TextInputProps } from "react-native";
import { minTouchTarget, pillRadius, spacing } from "@taskbot/design-tokens";
import { useAnelDeFoco } from "./estilos";
import { Texto, useEstiloDeTexto } from "./texto";
import { useTokens } from "./preferencias";
import { useEstilos } from "./espacamento";

export interface CampoTextoProps extends Omit<TextInputProps, "style"> {
  rotulo: string;
  /** Texto de apoio embaixo do campo. */
  dica?: string;
  /** Mensagem de erro: troca a dica e pinta a borda (o texto diz o erro, não só a cor). */
  erro?: string;
}

/** Campo de texto com rótulo, como o `CampoTexto` da web (Figma: Formulários e feedback). */
export function CampoTexto({ rotulo, dica, erro, onFocus, onBlur, ...props }: CampoTextoProps) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const foco = useAnelDeFoco(cores);
  const [focado, setFocado] = useState(false);
  const estilo = useEstiloDeTexto({ family: "body", size: 16, weight: 400, lineHeight: 1.5 });
  const apoio = erro ?? dica;
  return (
    <View style={styles.campo}>
      <Texto importantForAccessibility="no" accessibilityElementsHidden papel={{ family: "body", size: 14, weight: 600, lineHeight: 1.5 }}>
        {rotulo}
      </Texto>
      <TextInput
        {...props}
        accessibilityLabel={rotulo}
        accessibilityHint={apoio}
        placeholderTextColor={cores.textoSuave}
        onFocus={(e) => {
          setFocado(true);
          foco.onFocus(e);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocado(false);
          foco.onBlur();
          onBlur?.(e);
        }}
        style={[
          styles.caixa,
          estilo,
          {
            color: cores.texto,
            backgroundColor: cores.superficie,
            borderColor: erro ? cores.erro : focado ? cores.marca : cores.borda,
          },
          foco.estilo,
        ]}
      />
      {apoio && (
        <View style={styles.mensagem} accessibilityLiveRegion={erro ? "polite" : undefined}>
          {erro && <View style={[styles.iconeErro, { backgroundColor: cores.erro }]} />}
          <Texto papel={{ family: "body", size: 13, weight: erro ? 600 : 400, lineHeight: 1.5 }} cor={erro ? "erro" : "textoSuave"} style={styles.textoDaMensagem}>
            {apoio}
          </Texto>
        </View>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { gap: spacing[1] },
  caixa: { minHeight: minTouchTarget, paddingVertical: spacing[3], paddingHorizontal: spacing[3] + 2, borderWidth: 1.5, borderRadius: 8 },
  mensagem: { flexDirection: "row", alignItems: "center", gap: 6 },
  iconeErro: { width: 14, height: 14, borderRadius: pillRadius },
  textoDaMensagem: { flexShrink: 1 },
});
