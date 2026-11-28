import { colors, skillColors, type ColorScheme } from "./colors";
import { motion, radius, spacing, touchTarget } from "./layout";
import { fontFamilies, type UiMode } from "./typography";

const kebab = (s: string) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);

function schemeVars(scheme: ColorScheme): string {
  return Object.entries(colors[scheme])
    .map(([k, v]) => `--cor-${kebab(k)}: ${v};`)
    .join(" ");
}

/** Permite trocar o nome da fonte (ex.: next/font gera nomes próprios em variáveis CSS). */
export type FontResolver = (family: string) => string;
const byName: FontResolver = (family) => `"${family}"`;

function modeVars(mode: UiMode, font: FontResolver): string {
  return [
    `--fonte-titulo: ${font(fontFamilies[mode].title)}, system-ui, sans-serif;`,
    `--fonte-corpo: ${font(fontFamilies[mode].body)}, system-ui, sans-serif;`,
    `--raio-cartao: ${radius[mode].card}px;`,
    `--raio-botao: ${radius[mode].button}px;`,
    `--alvo-toque: ${touchTarget[mode]}px;`,
  ].join(" ");
}

/** Gera as variáveis CSS do Design System para a web. */
export function toCss(font: FontResolver = byName): string {
  const skills = Object.entries(skillColors)
    .map(([k, v]) => `--habilidade-${k}: ${v.tile}; --habilidade-${k}-forte: ${v.strong};`)
    .join(" ");
  const space = Object.entries(spacing)
    .map(([k, v]) => `--espaco-${k}: ${v}px;`)
    .join(" ");
  return [
    `:root { ${schemeVars("claro")} ${skills} ${space} ${modeVars("pais", font)} --transicao: ${motion.transitionMs}ms ${motion.easing}; }`,
    `@media (prefers-color-scheme: dark) { :root:not([data-tema="claro"]) { ${schemeVars("escuro")} } }`,
    `:root[data-tema="escuro"] { ${schemeVars("escuro")} }`,
    `[data-modo="atelie"] { ${modeVars("atelie", font)} }`,
    `[data-modo="laboratorio"] { ${modeVars("laboratorio", font)} }`,
    `[data-modo="pais"] { ${modeVars("pais", font)} }`,
    `@media (prefers-reduced-motion: reduce) { :root { --transicao: 0ms linear; } }`,
    `[data-baixo-estimulo="true"] { --transicao: 0ms linear; }`,
  ].join("\n");
}
