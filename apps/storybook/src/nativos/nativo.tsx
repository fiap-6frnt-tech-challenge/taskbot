import type { Decorator } from "@storybook/react-native-web-vite";
import { ProvedorDePreferencias, type NivelFonte, type Preferencias } from "@taskbot/ui-native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

/**
 * As mesmas preferências da barra de ferramentas, entregues ao provedor de @taskbot/ui-native
 * (no app, elas vêm do perfil da criança). Junta a barra (globals) com o que a história fixa.
 */
export const comPreferencias: Decorator = (Story, { globals, storyGlobals }) => {
  const g = { ...globals, ...storyGlobals };
  const valor: Preferencias = {
    modo: g.modo,
    tema: g.tema,
    contraste: g.contraste === "alto" ? "alto" : "padrao",
    fonte: g.fonte,
    nivelFonte: Number(g.nivelFonte) as NivelFonte,
    baixoEstimulo: g.baixoEstimulo === "sim",
  };
  return (
    <ProvedorDePreferencias valor={valor}>
      <Story />
    </ProvedorDePreferencias>
  );
};

/** Só para arrumar as histórias. */
export function Linha({ children }: { children: ReactNode }) {
  return <View style={styles.linha}>{children}</View>;
}

export function Coluna({ children, largura = 360 }: { children: ReactNode; largura?: number }) {
  return <View style={[styles.coluna, { maxWidth: largura }]}>{children}</View>;
}

const styles = StyleSheet.create({
  linha: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 16 },
  coluna: { gap: 16, width: "100%" },
});
