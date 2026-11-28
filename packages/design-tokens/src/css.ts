import { colors, highContrast, skillColors, type ColorScheme, type SemanticColors } from "./colors";
import { shadowToCss, shadows, type ShadowName } from "./effects";
import { buttonHeights, focusRing, minTouchTarget, pillRadius, radius, spacing, touchTarget } from "./layout";
import { motion } from "./motion";
import { accessibleFonts, fontFamilies, fontScaleSteps, readingSpacing, type ReadingFont, type UiMode } from "./typography";

/** superficie2 → superficie-2, textoSuave → texto-suave */
const kebab = (s: string) => s.replace(/([a-z])([A-Z0-9])/g, "$1-$2").toLowerCase();

export const colorVarName = (key: keyof SemanticColors) => `--cor-${kebab(key)}`;

const rem = (px: number) => `${px / 16}rem`;

/** Cresce com os níveis de fonte sem ficar abaixo do valor em px. */
const atLeast = (px: number) => `max(${px}px, ${rem(px)})`;

const modes: UiMode[] = ["atelie", "laboratorio", "pais"];
const readingFonts: ReadingFont[] = ["leitura_facilitada", "dislexia"];

/** Permite trocar o nome da fonte (ex.: next/font gera nomes próprios em variáveis CSS). */
export type FontResolver = (family: string) => string;
const byName: FontResolver = (family) => `"${family}"`;

function colorVars(semantic: Partial<SemanticColors>): string {
  return (Object.entries(semantic) as [keyof SemanticColors, string][]).map(([k, v]) => `${colorVarName(k)}: ${v};`).join(" ");
}

function schemeVars(scheme: ColorScheme): string {
  const skills = Object.entries(skillColors[scheme])
    .map(([k, v]) => `--habilidade-${k}-forte: ${v.forte}; --habilidade-${k}-suave: ${v.suave};`)
    .join(" ");
  return `${colorVars(colors[scheme])} ${skills}`;
}

/** `var()` é resolvido onde a variável é declarada: quem muda `--espacamento` repete a escala. */
function spacingVars(): string {
  const scale = Object.entries(spacing).map(([step, px]) => `--espaco-${step}: calc(${rem(px)} * var(--espacamento));`);
  return [...scale, "--altura-linha: calc(1.5 * var(--espacamento));"].join(" ");
}

function modeVars(mode: UiMode, font: FontResolver): string {
  const r = radius[mode];
  return [
    `--fonte-titulo: ${font(fontFamilies[mode].title)}, system-ui, sans-serif;`,
    `--fonte-corpo: ${font(fontFamilies[mode].body)}, system-ui, sans-serif;`,
    `--raio-cartao: ${r.card}px;`,
    `--raio-cartao-tarefa: ${r.taskCard}px;`,
    `--raio-item: ${r.item}px;`,
    `--raio-botao: ${r.button}px;`,
    `--raio-botao-grande: ${r.buttonLarge}px;`,
    `--raio-selo: ${r.badge}px;`,
    `--alvo-toque: ${atLeast(touchTarget[mode])};`,
  ].join(" ");
}

function readingFontVars(kind: ReadingFont, font: FontResolver): string {
  const atkinson = font(accessibleFonts.leitura_facilitada);
  const family = kind === "dislexia" ? `${font(accessibleFonts.dislexia)}, ${atkinson}` : atkinson;
  return [
    `--fonte-titulo: ${family}, system-ui, sans-serif;`,
    `--fonte-corpo: ${family}, system-ui, sans-serif;`,
    `--espacamento: ${readingSpacing[kind]};`,
    spacingVars(),
  ].join(" ");
}

function globalVars(): string {
  const shadowVars = (Object.keys(shadows) as ShadowName[]).map(
    (name) => `--sombra-${kebab(name)}: ${shadowToCss(name, (token) => `var(${colorVarName(token)})`)};`,
  );
  return [
    `--raio-pilula: ${pillRadius}px;`,
    `--alvo-minimo: ${atLeast(minTouchTarget)};`,
    `--botao-mini: ${atLeast(buttonHeights.mini)};`,
    `--botao-padrao: ${atLeast(buttonHeights.padrao)};`,
    `--botao-grande: ${atLeast(buttonHeights.grande)};`,
    `--foco-largura: ${focusRing.width}px;`,
    `--foco-afastamento: ${focusRing.offset}px;`,
    ...shadowVars,
    `--desfoque-vidro: ${shadows.vidro.backdropBlur ?? 0}px;`,
    `--transicao: ${motion.transitionMs}ms ${motion.easing};`,
    "--escala-fonte: 1;",
    "--espacamento: 1;",
  ].join(" ");
}

/**
 * Variáveis CSS do Design System para a web. Atributos: `data-modo`, `data-tema` (sem ele, segue o
 * sistema), `data-contraste="alto"` (no mesmo elemento de `data-tema`), `data-fonte`,
 * `data-fonte-nivel` (1 a 4, na raiz) e `data-baixo-estimulo="true"`.
 */
export function toCss(font: FontResolver = byName): string {
  return [
    `:root { ${schemeVars("claro")} ${globalVars()} ${spacingVars()} ${modeVars("pais", font)} }`,
    `@media (prefers-color-scheme: dark) { :root:not([data-tema="claro"]) { ${schemeVars("escuro")} } }`,
    `[data-tema="claro"] { ${schemeVars("claro")} }`,
    `[data-tema="escuro"] { ${schemeVars("escuro")} }`,
    `[data-contraste="alto"] { ${colorVars(highContrast.claro)} }`,
    `@media (prefers-color-scheme: dark) { [data-contraste="alto"]:not([data-tema="claro"]) { ${colorVars(highContrast.escuro)} } }`,
    `[data-tema="escuro"][data-contraste="alto"] { ${colorVars(highContrast.escuro)} }`,
    ...modes.map((mode) => `[data-modo="${mode}"] { ${modeVars(mode, font)} }`),
    // Depois dos modos, para valer também dentro de áreas com data-modo
    ...readingFonts.map((kind) => `[data-fonte="${kind}"], [data-fonte="${kind}"] [data-modo] { ${readingFontVars(kind, font)} }`),
    ...Object.entries(fontScaleSteps).map(([level, scale]) => `[data-fonte-nivel="${level}"] { --escala-fonte: ${scale}; }`),
    "@media (prefers-reduced-motion: reduce) { :root { --transicao: 0ms linear; } }",
    '[data-baixo-estimulo="true"] { --transicao: 0ms linear; }',
  ].join("\n");
}
