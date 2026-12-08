import { LOGO } from "./ilustracoes";

/**
 * Logo do TaskBot. Horizontal = símbolo + "TaskBot✓"; o símbolo sozinho vai na barra compacta.
 * `altura` em px (o Figma usa 67, 42 na barra lateral e 28 no cabeçalho do celular).
 */
export function Logo({ variante = "horizontal", altura = 42 }: { variante?: "horizontal" | "simbolo"; altura?: number }) {
  const horizontal = variante === "horizontal";
  return (
    <svg
      role="img"
      aria-label="TaskBot"
      viewBox={horizontal ? "0 0 272 68" : "0 0 60 68"}
      fill="none"
      height={altura}
      width={(altura * (horizontal ? 272 : 60)) / 68}
      style={{ display: "block", flex: "none" }}
      dangerouslySetInnerHTML={{ __html: horizontal ? LOGO.simbolo + LOGO.palavra : LOGO.simbolo }}
    />
  );
}
