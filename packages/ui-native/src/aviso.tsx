import { useEffect, useState, type ReactNode } from "react";
import { AccessibilityInfo, Platform, Pressable, StyleSheet, View } from "react-native";
import { minTouchTarget, radius, spacing, type SemanticColors } from "@taskbot/design-tokens";
import { fundoPressionado, sombra, useAnelDeFoco } from "./estilos";
import { Icone, type NomeIcone } from "./icone";
import { usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

export type TipoAviso = "sucesso" | "informacao" | "enviado" | "ajuda" | "erro";

const TIPOS: Record<TipoAviso, { icone: NomeIcone; fundo: keyof SemanticColors }> = {
  sucesso: { icone: "check", fundo: "feitoSuave" },
  informacao: { icone: "sino", fundo: "marcaSuave" },
  enviado: { icone: "peca", fundo: "pecaSuave" },
  ajuda: { icone: "ajuda", fundo: "ajudaSuave" },
  erro: { icone: "duvida", fundo: "erroSuave" },
};

export interface AvisoProps {
  tipo?: TipoAviso;
  children: ReactNode;
  onFechar: () => void;
  /** Ação curta, como `<Botao estilo="fantasma" tamanho="mini">Desfazer</Botao>`. */
  acao?: ReactNode;
  /** ms; o de erro só sai quando alguém fecha. */
  duracao?: number;
}

function useLeitorDeTela(): boolean {
  const [ligado, setLigado] = useState(false);
  useEffect(() => {
    let vivo = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((valor) => {
      if (vivo) setLigado(valor);
    });
    const assinatura = AccessibilityInfo.addEventListener("screenReaderChanged", setLigado);
    return () => {
      vivo = false;
      assinatura.remove();
    };
  }, []);
  return ligado;
}

/**
 * Toast (Figma: Formulários e feedback › Aviso). Some em 5 s e pausa enquanto o dedo está em cima.
 * Com o leitor de tela ligado, só sai quando alguém fecha, para dar tempo de ouvir. O de erro também.
 * No app, fica acima das abas (`AreaDeAvisos`).
 */
export function Aviso({ tipo = "informacao", children, onFechar, acao, duracao = 5000 }: AvisoProps) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const leitorDeTela = useLeitorDeTela();
  const [pausado, setPausado] = useState(false);
  const foco = useAnelDeFoco(cores, -3);
  const erro = tipo === "erro";
  const { icone, fundo } = TIPOS[tipo];

  useEffect(() => {
    if (erro || pausado || leitorDeTela) return;
    const timer = setTimeout(onFechar, duracao);
    return () => clearTimeout(timer);
  }, [erro, pausado, leitorDeTela, duracao, onFechar]);

  useEffect(() => {
    // O iOS não anuncia regiões vivas: o aviso é lido ao aparecer
    if (Platform.OS === "ios" && typeof children === "string") AccessibilityInfo.announceForAccessibility(children);
  }, [children]);

  return (
    <View
      accessibilityLiveRegion={erro ? "assertive" : "polite"}
      onTouchStart={() => setPausado(true)}
      onTouchEnd={() => setPausado(false)}
      onTouchCancel={() => setPausado(false)}
      style={[
        styles.aviso,
        {
          backgroundColor: cores[fundo],
          borderColor: erro ? cores.erro : cores.borda,
          borderWidth: erro ? 1.5 : 1,
          boxShadow: sombra("botaoAjuda", cores),
        },
      ]}
    >
      <Icone nome={icone} tamanho={32} />
      <View style={styles.mensagem}>
        {typeof children === "string" ? (
          <Texto papel={{ family: "body", size: 16, weight: modo === "atelie" ? 700 : 600, lineHeight: 1.5 }} cor={erro ? "erro" : "texto"}>
            {children}
          </Texto>
        ) : (
          children
        )}
      </View>
      {acao}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Fechar aviso"
        onPress={onFechar}
        onFocus={foco.onFocus}
        onBlur={foco.onBlur}
        style={({ pressed }) => [
          styles.fechar,
          { borderRadius: radius[modo].button, backgroundColor: pressed ? fundoPressionado(cores[fundo], cores) : "transparent" },
          foco.estilo,
        ]}
      >
        <Texto papel={{ family: "body", size: 16, weight: 600, lineHeight: 1.5 }} cor="textoSuave">
          ✕
        </Texto>
      </Pressable>
    </View>
  );
}

/** Pilha de avisos no pé da tela, acima das abas. Não bloqueia toques no que está atrás. */
export function AreaDeAvisos({ children }: { children: ReactNode }) {
  const styles = useEstilos(estilos);
  return (
    <View pointerEvents="box-none" style={styles.area}>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  area: { position: "absolute", left: spacing[4], right: spacing[4], bottom: spacing[4], alignItems: "center", gap: spacing[3] },
  aviso: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing[3],
    width: "100%",
    maxWidth: 420,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    // Raio de 14 px do Figma, sem token
    borderRadius: 14,
  },
  mensagem: { flex: 1 },
  fechar: {
    alignItems: "center",
    justifyContent: "center",
    minWidth: minTouchTarget,
    minHeight: minTouchTarget,
    marginVertical: -spacing[3],
    marginRight: -spacing[3],
  },
});
