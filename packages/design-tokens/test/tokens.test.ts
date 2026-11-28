import { describe, expect, it } from "vitest";
import {
  buttonHeights,
  contrastPairs,
  contrastRatio,
  fontScaleSteps,
  minTouchTarget,
  resolveColors,
  toCss,
  touchTarget,
  type ColorScheme,
} from "../src";

const schemes: ColorScheme[] = ["claro", "escuro"];

describe("contraste WCAG AA", () => {
  for (const scheme of schemes) {
    for (const contrast of ["padrao", "alto"] as const) {
      const c = resolveColors(scheme, contrast);
      for (const pair of contrastPairs) {
        it(`${pair.label} · ${scheme} · contraste ${contrast}`, () => {
          expect(contrastRatio(c[pair.foreground], c[pair.background])).toBeGreaterThanOrEqual(pair.minimum);
        });
      }
    }
  }

  it("reproduz a tabela do Figma", () => {
    expect(contrastRatio("#272343", "#F6F3FF")).toBeCloseTo(13.63, 1);
    expect(contrastRatio("#FFFFFF", "#5B4BDB")).toBeCloseTo(6.04, 1);
    expect(contrastRatio("#B13E77", "#FCE2EF")).toBeCloseTo(4.51, 1);
  });

  it("alto contraste chega ao nível AAA no texto", () => {
    for (const scheme of schemes) {
      const c = resolveColors(scheme, "alto");
      expect(contrastRatio(c.texto, c.fundo)).toBeGreaterThanOrEqual(7);
      expect(contrastRatio(c.marca, c.fundo)).toBeGreaterThanOrEqual(7);
    }
  });
});

describe("leitura e toque", () => {
  it("4 níveis de fonte: 100%, 112,5%, 125% e 140%", () => {
    expect(Object.values(fontScaleSteps)).toEqual([1, 1.125, 1.25, 1.4]);
  });

  it("botão principal nunca fica abaixo do alvo mínimo e o Ateliê usa o grande", () => {
    for (const height of Object.values(touchTarget)) expect(height).toBeGreaterThanOrEqual(minTouchTarget);
    expect(touchTarget.atelie).toBe(buttonHeights.grande);
  });
});

describe("CSS gerado", () => {
  const css = toCss();

  it("usa as cores do Figma", () => {
    expect(css).toContain("--cor-marca: #5B4BDB;");
    expect(css).toContain("--cor-superficie-2: #F1EDFF;");
    expect(css).toContain("--habilidade-organizacao-suave: #C9F1F1;");
  });

  it("cobre tema, contraste, fonte de leitura, níveis e baixo estímulo", () => {
    for (const selector of [
      '[data-tema="escuro"]',
      '[data-contraste="alto"]',
      '[data-fonte="dislexia"]',
      '[data-fonte-nivel="4"] { --escala-fonte: 1.4; }',
      '[data-baixo-estimulo="true"]',
      "prefers-reduced-motion",
    ]) {
      expect(css).toContain(selector);
    }
  });

  it("alvos de toque em rem com piso em px", () => {
    expect(css).toContain("--alvo-minimo: max(48px, 3rem);");
    expect(css).toContain("--alvo-toque: max(64px, 4rem);");
  });
});
