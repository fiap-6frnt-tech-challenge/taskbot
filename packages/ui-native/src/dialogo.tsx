import { useEffect, useRef, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, Modal, Platform, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { spacing, type UiMode } from "@taskbot/design-tokens";
import { BotaoCheio } from "./botao";
import { Cartao } from "./cartao";
import { usePreferencias } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

export interface DialogoProps {
  aberto: boolean;
  /** Botão Voltar do Android, ou fechar por código. */
  onFechar: () => void;
  titulo: string;
  /** Linha pequena em maiúsculas acima do título (ex.: "Nova patente!"). */
  sobrelinha?: string;
  /** Mascote no Ateliê e no Laboratório (`<Mascote expressao="…" />`); a área dos pais não usa. */
  ilustracao?: ReactNode;
  /** Texto do diálogo; um texto simples vira `Texto` na cor suave. */
  children?: ReactNode;
  /**
   * Botões. Pais: secundária e depois a principal. Ateliê e Laboratório: principal primeiro.
   * No celular ficam empilhados com a principal em cima; no tablet, lado a lado.
   */
  acoes?: ReactNode;
}

const LARGURA: Record<UiMode, number> = { pais: 440, laboratorio: 460, atelie: 480 };

/** Título de 28 px no Ateliê, 26 px no Laboratório e 20 px nos pais (DESIGN.md, seção 4). */
const TITULO_DO_DIALOGO = {
  atelie: { family: "title", size: 28, weight: 800, lineHeight: 1.15 },
  laboratorio: { family: "title", size: 26, weight: 700, lineHeight: 1.15 },
  pais: { family: "title", size: 20, weight: 700, lineHeight: 1.2 },
} as const;

/** Texto de diálogo e de estado da tela: 16/24, na cor suave. */
export const TEXTO_DO_DIALOGO = { family: "body", size: 16, weight: 400, lineHeight: 1.5 } as const;

const SOBRELINHA = { family: "body", size: 12, weight: 700, lineHeight: 1.33, letterSpacing: 0.1 } as const;

/**
 * Diálogo modal com fundo escurecido a 40%. O Voltar do Android fecha (como o Esc da web), e o
 * leitor de tela começa pelo título. Ateliê centralizado; Laboratório e pais alinhados à esquerda.
 */
export function Dialogo({ aberto, onFechar, titulo, sobrelinha, ilustracao, children, acoes }: DialogoProps) {
  const styles = useEstilos(estilos);
  const { modo, animar } = usePreferencias();
  const { width } = useWindowDimensions();
  const tituloRef = useRef<ComponentRef<typeof Text>>(null);
  const atelie = modo === "atelie";
  const empilhar = width < 768;

  useEffect(() => {
    if (!aberto || Platform.OS === "web") return;
    // Leva o foco do leitor de tela ao título quando o diálogo abre
    const timer = setTimeout(() => {
      if (tituloRef.current) AccessibilityInfo.sendAccessibilityEvent(tituloRef.current, "focus");
    }, 300);
    return () => clearTimeout(timer);
  }, [aberto]);

  const alinhamento = atelie ? "center" : "flex-start";
  return (
    <Modal visible={aberto} transparent animationType={animar ? "fade" : "none"} onRequestClose={onFechar} statusBarTranslucent>
      <ScrollView style={styles.fundo} contentContainerStyle={styles.centro}>
        <Cartao accessibilityViewIsModal style={[styles.dialogo, { maxWidth: LARGURA[modo], alignItems: alinhamento }]}>
          {ilustracao}
          {sobrelinha && (
            <Texto papel={SOBRELINHA} cor="peca" style={[styles.maiusculas, atelie && styles.centralizado]}>
              {sobrelinha}
            </Texto>
          )}
          <Texto ref={tituloRef} accessibilityRole="header" papel={TITULO_DO_DIALOGO[modo]} style={atelie && styles.centralizado}>
            {titulo}
          </Texto>
          {children !== undefined && (
            <View style={[styles.corpo, { alignItems: alinhamento }]}>
              {typeof children === "string" ? (
                <Texto papel={TEXTO_DO_DIALOGO} cor="textoSuave" style={atelie && styles.centralizado}>
                  {children}
                </Texto>
              ) : (
                children
              )}
            </View>
          )}
          {acoes && (
            <View
              style={[
                styles.acoes,
                empilhar
                  ? { flexDirection: modo === "pais" ? "column-reverse" : "column", alignItems: "stretch" }
                  : { flexDirection: "row", flexWrap: "wrap", justifyContent: modo === "pais" ? "flex-end" : alinhamento },
              ]}
            >
              <BotaoCheio.Provider value={empilhar}>{acoes}</BotaoCheio.Provider>
            </View>
          )}
        </Cartao>
      </ScrollView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  fundo: { flex: 1, backgroundColor: "rgba(0, 0, 0, 0.4)" },
  centro: { flexGrow: 1, alignItems: "center", justifyContent: "center", padding: spacing[4] },
  dialogo: { width: "100%", gap: spacing[3] },
  corpo: { alignSelf: "stretch", gap: spacing[2] + 2 },
  acoes: { alignSelf: "stretch", gap: spacing[2] + 2, marginTop: spacing[1] },
  centralizado: { textAlign: "center" },
  maiusculas: { textTransform: "uppercase" },
});
