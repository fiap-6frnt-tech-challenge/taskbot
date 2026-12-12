import { createContext, useContext, useMemo } from "react";
import { View } from "react-native";
import { SvgXml } from "react-native-svg";
import { ICONES, LOGO, MASCOTE } from "@taskbot/ui/ilustracoes";
import { useCoresDeHabilidade, usePreferencias, useTokens } from "./preferencias";
import { svgComCores } from "./svg";

export type NomeIcone = keyof typeof ICONES;
export type ExpressaoMascote = keyof typeof MASCOTE;

export const ehNomeDeIcone = (nome: string): nome is NomeIcone => Object.hasOwn(ICONES, nome);

/** Tamanho do ícone quando quem o contém decide (o Botão usa 24 px e 28 px no Grande). */
export const TamanhoDoIcone = createContext<number | undefined>(undefined);

/**
 * Ícone Duotone do Figma: o desenho do Ateliê no Ateliê e o do Laboratório nas outras áreas.
 * Decorativo: fica fora do leitor de tela, e o texto ao lado dá o sentido.
 */
export function Icone({ nome, tamanho }: { nome: NomeIcone; tamanho?: number }) {
  const { modo } = usePreferencias();
  const cores = useTokens();
  const habilidades = useCoresDeHabilidade();
  const doContexto = useContext(TamanhoDoIcone);
  const lado = tamanho ?? doContexto ?? 24;
  const desenho = ICONES[nome][modo === "atelie" ? "atelie" : "laboratorio"];
  const xml = useMemo(
    () => `<svg viewBox="0 0 64 64" fill="none">${svgComCores(desenho, { cores, habilidades })}</svg>`,
    [desenho, cores, habilidades],
  );
  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden style={{ width: lado, height: lado }}>
      <SvgXml xml={xml} width={lado} height={lado} />
    </View>
  );
}

const DESCRICOES: Record<ExpressaoMascote, string> = {
  feliz: "Faísca, o robô, feliz",
  incentivo: "Faísca, o robô, piscando para incentivar",
  foco: "Faísca, o robô, concentrado",
  pediuAjuda: "Faísca, o robô, chamando ajuda",
  esperando: "Faísca, o robô, esperando",
  comemora: "Faísca, o robô, comemorando",
  felizComCheck: "Faísca, o robô, feliz com o ✓ do peito aceso",
  comemoraComFaiscas: "Faísca, o robô, comemorando entre faíscas",
};

/** Faísca, o mascote, nas expressões do Figma (cores fixas). `descricao` troca o texto alternativo. */
export function Mascote({ expressao, tamanho = 120, descricao }: { expressao: ExpressaoMascote; tamanho?: number; descricao?: string }) {
  const mascote = MASCOTE[expressao];
  const [, , largura = 1, altura = 1] = mascote.viewBox.split(/\s+/).map(Number);
  const alto = Math.round((tamanho * altura) / largura);
  const xml = useMemo(() => `<svg viewBox="${mascote.viewBox}" fill="none">${mascote.svg}</svg>`, [mascote]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={descricao ?? DESCRICOES[expressao]} style={{ width: tamanho, height: alto }}>
      <SvgXml xml={xml} width={tamanho} height={alto} />
    </View>
  );
}

/** Logo do TaskBot (símbolo + "TaskBot✓"), como o `Logo` da web. O Figma usa 28 px de altura no cabeçalho do celular. */
export function Logo({ altura = 28 }: { altura?: number }) {
  const cores = useTokens();
  const habilidades = useCoresDeHabilidade();
  const largura = Math.round((altura * 272) / 68);
  // A palavra pinta com a cor do texto do tema
  const xml = useMemo(
    () => `<svg viewBox="0 0 272 68" fill="none">${LOGO.simbolo}${svgComCores(LOGO.palavra, { cores, habilidades })}</svg>`,
    [cores, habilidades],
  );
  return (
    <View accessible accessibilityRole="image" accessibilityLabel="TaskBot" style={{ width: largura, height: altura }}>
      <SvgXml xml={xml} width={largura} height={altura} />
    </View>
  );
}
