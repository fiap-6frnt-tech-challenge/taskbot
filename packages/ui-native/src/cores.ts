/** Contas de cor que o React Native não faz sozinho. Sem dependência de React Native (testáveis). */

function canais(hex: string): [number, number, number] {
  const valor = hex.replace("#", "").slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(valor.slice(i, i + 2), 16)) as [number, number, number];
}

/**
 * Mistura `por` sobre `base` (`color-mix` da web, que o React Native não tem). Usado no toque do
 * botão e da tecla: 12% da cor do texto sobre o fundo, a mesma regra do hover da web.
 */
export function misturar(base: string, por: string, peso: number): string {
  const a = canais(base);
  const b = canais(por);
  const hex = a.map((canal, i) => Math.round(canal + ((b[i] ?? canal) - canal) * peso).toString(16).padStart(2, "0"));
  return `#${hex.join("")}`.toUpperCase();
}

/** Cor com transparência (`#RRGGBB` → `#RRGGBBAA`). */
export function comAlfa(hex: string, alfa: number): string {
  const aa = Math.round(alfa * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex.slice(0, 7)}${aa}`.toUpperCase();
}
