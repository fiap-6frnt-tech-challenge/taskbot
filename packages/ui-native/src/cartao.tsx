import { View, type ViewProps } from "react-native";
import { radius, spacing } from "@taskbot/design-tokens";
import { useFatorDeEspaco } from "./espacamento";
import { sombra } from "./estilos";
import { usePreferencias, useTokens } from "./preferencias";

/**
 * Contêiner do Design System (o mesmo do diálogo e do estado da tela na web). Ateliê: sem borda,
 * sombra de cartão e 28 px de respiro. Laboratório e pais: borda, sombra de vidro e 24 px.
 */
export function Cartao({ style, ...props }: ViewProps) {
  const cores = useTokens();
  const { modo } = usePreferencias();
  const atelie = modo === "atelie";
  const fator = useFatorDeEspaco();
  return (
    <View
      {...props}
      style={[
        {
          padding: (atelie ? spacing[6] + spacing[1] : spacing[6]) * fator,
          borderWidth: 1,
          borderColor: atelie ? "transparent" : cores.borda,
          borderRadius: radius[modo].card,
          backgroundColor: cores.superficie,
          boxShadow: sombra(atelie ? "cartao" : "vidro", cores),
        },
        style,
      ]}
    />
  );
}
