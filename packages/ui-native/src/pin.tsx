import { Platform, Pressable, StyleSheet, View } from "react-native";
import { pillRadius, spacing } from "@taskbot/design-tokens";
import { fundoPressionado, useAnelDeFoco } from "./estilos";
import { descricaoDoPin, mensagemDoPin, type EstadoPin } from "./pin-mensagem";
import { usePreferencias, useTokens } from "./preferencias";
import { Texto } from "./texto";
import { useEstilos } from "./espacamento";

export { MENSAGENS_DO_PIN, mensagemDoPin, type EstadoPin } from "./pin-mensagem";

export interface CampoDePinProps {
  /** Dígitos já digitados. Na tela aparecem só como pontos. */
  valor: string;
  /** "digitando" (padrão), "erro" (PIN errado) ou "confirmado" (entrando). */
  estado?: EstadoPin;
  /** Troca a mensagem padrão (ex.: "Oi, Lia! Abrindo o seu Ateliê…" no confirmado). */
  mensagem?: string;
  /** Quantidade de dígitos. Padrão: 4. */
  digitos?: number;
}

/**
 * Campo de PIN da criança (Figma: Formulários e feedback). Caixas de 60 × 68 px; a próxima a
 * preencher tem contorno da marca. Erro sem vermelho, com a cor de ajuda; confirmado na cor de feito.
 * Sem tempo limite: nada se apaga sozinho. Use com o `TecladoNumerico`.
 */
export function CampoDePin({ valor, estado = "digitando", mensagem, digitos = 4 }: CampoDePinProps) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const digitados = Math.min(valor.length, digitos);
  const tom = estado === "erro" ? cores.ajuda : estado === "confirmado" ? cores.feito : undefined;
  const texto = mensagem ?? mensagemDoPin(digitados, digitos, estado);
  const descricao = descricaoDoPin(digitados, digitos);
  // Na web, o react-native-web descarta o accessibilityValue e um aria-label precisa de papel
  const acessibilidade =
    Platform.OS === "web" ? { role: "img" as const, accessibilityLabel: `PIN: ${descricao}` } : { accessibilityLabel: "PIN", accessibilityValue: { text: descricao } };

  return (
    <View style={styles.campo}>
      <View accessible {...acessibilidade} style={styles.caixas}>
        {Array.from({ length: digitos }, (_, i) => {
          const cheia = i < digitados;
          const proxima = estado === "digitando" && i === digitados;
          return (
            <View
              key={i}
              style={[
                styles.caixa,
                {
                  backgroundColor: cheia ? cores.marcaSuave : cores.superficie,
                  borderColor: tom ?? (proxima ? cores.marca : cheia ? cores.marcaSuave : cores.borda),
                },
              ]}
            >
              {cheia && <View style={[styles.ponto, { backgroundColor: estado === "confirmado" ? cores.feito : cores.marca }]} />}
            </View>
          );
        })}
      </View>
      <Texto
        papel={{ family: "body", size: 15, weight: 700, lineHeight: 1.6 }}
        cor={estado === "erro" ? "ajuda" : estado === "confirmado" ? "feito" : "textoSuave"}
        accessibilityLiveRegion="polite"
        style={styles.mensagem}
      >
        {texto}
      </Texto>
    </View>
  );
}

export interface TecladoNumericoProps {
  onDigito: (digito: string) => void;
  onApagar: () => void;
  /** Enquanto confere o PIN ou depois de confirmado. */
  desabilitado?: boolean;
}

const LINHAS = [
  ["1", "2", "3"],
  ["4", "5", "6"],
  ["7", "8", "9"],
  [null, "0", "apagar"],
] as const;

function Tecla({ rotulo, desabilitado, onPress }: { rotulo: string; desabilitado?: boolean; onPress: () => void }) {
  const styles = useEstilos(estilos);
  const cores = useTokens();
  const { modo } = usePreferencias();
  const foco = useAnelDeFoco(cores);
  const apagar = rotulo === "apagar";
  const fundo = apagar ? cores.superficie2 : cores.superficie;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={apagar ? "Apagar" : rotulo}
      aria-disabled={!!desabilitado}
      disabled={desabilitado}
      onPress={onPress}
      onFocus={foco.onFocus}
      onBlur={foco.onBlur}
      style={({ pressed }) => [
        styles.tecla,
        { backgroundColor: pressed ? fundoPressionado(fundo, cores) : fundo, borderColor: cores.borda, opacity: desabilitado ? 0.45 : 1 },
        foco.estilo,
      ]}
    >
      <Texto papel={{ family: "title", size: apagar ? 24 : 28, weight: modo === "atelie" ? 800 : 700, lineHeight: 1.2 }}>{apagar ? "⌫" : rotulo}</Texto>
    </Pressable>
  );
}

/** Teclado numérico de 3 colunas com teclas de 88 × 72 px (o Figma pede no mínimo 72 px). */
export function TecladoNumerico({ onDigito, onApagar, desabilitado }: TecladoNumericoProps) {
  const styles = useEstilos(estilos);
  return (
    <View style={styles.teclado}>
      {LINHAS.map((linha, i) => (
        <View key={i} style={styles.linha}>
          {linha.map((tecla) =>
            tecla === null ? (
              // Chave própria: o índice 0 viraria "0" e repetiria a chave da tecla 0
              <View key="vazio" style={styles.vazio} />
            ) : (
              <Tecla key={tecla} rotulo={tecla} desabilitado={desabilitado} onPress={tecla === "apagar" ? onApagar : () => onDigito(tecla)} />
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  campo: { alignItems: "center", gap: spacing[3] },
  caixas: { flexDirection: "row", gap: 14 },
  caixa: { width: 60, height: 68, alignItems: "center", justifyContent: "center", borderWidth: 2.5, borderRadius: 18 },
  ponto: { width: spacing[4], height: spacing[4], borderRadius: pillRadius },
  mensagem: { textAlign: "center" },
  teclado: { alignSelf: "center", gap: spacing[3] },
  linha: { flexDirection: "row", gap: spacing[3] },
  tecla: { width: 88, minHeight: 72, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderRadius: 20 },
  vazio: { width: 88 },
});
