import { animations } from "@taskbot/design-tokens";
import { useEffect, useState, type ReactNode } from "react";
import { Animated, Easing, Platform, type StyleProp, type ViewStyle } from "react-native";
import { usePreferencias } from "./preferencias";

const CICLO_MS = animations.mascoteFlutuando.durationMs as number;
const ALTURA = 7;

/** Figma, Movimento e som: o mascote sobe e desce 7 px em 3,2 s, só no Ateliê. Parado no baixo estímulo. */
export function Flutuante({ ativo, style, children }: { ativo: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const { modo, animar } = usePreferencias();
  const flutuar = ativo && animar && modo === "atelie";
  const [deslocamento] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (!flutuar) {
      deslocamento.setValue(0);
      return;
    }
    const meio = { duration: CICLO_MS / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: Platform.OS !== "web" };
    const laco = Animated.loop(Animated.sequence([
      Animated.timing(deslocamento, { toValue: -ALTURA, ...meio }),
      Animated.timing(deslocamento, { toValue: 0, ...meio }),
    ]));
    laco.start();
    return () => laco.stop();
  }, [flutuar, deslocamento]);

  return <Animated.View style={[style, { transform: [{ translateY: deslocamento }] }]}>{children}</Animated.View>;
}
