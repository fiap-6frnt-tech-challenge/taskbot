import { describe, expect, it } from "vitest";
import { fontFamilies, readingTypeScale, resolveColors, skillColors, typeScale, type ReadingFont, type UiMode } from "@taskbot/design-tokens";
import { ICONES } from "@taskbot/ui/ilustracoes";
import { comAlfa, misturar } from "../src/cores";
import { centralizarNaLinha, estiloDaFonte, familiaDoPapel, nomeDoPeso, PESOS_DAS_FONTES } from "../src/fontes";
import { estiloDaFonte as estiloDaFonteNaWeb } from "../src/fontes.web";
import { descricaoDoPin, mensagemDoPin } from "../src/pin-mensagem";
import { svgComCores } from "../src/svg";
import { CARTAO_DE_TAREFA, textoDePecas, tituloDoPasso } from "@taskbot/ui/rotina";

const modos: UiMode[] = ["atelie", "laboratorio", "pais"];
const fontesDeLeitura: ("padrao" | ReadingFont)[] = ["padrao", "leitura_facilitada", "dislexia"];

describe("fontes por peso", () => {
  it("escolhe o nome registrado do peso mais próximo", () => {
    expect(nomeDoPeso("Nunito", 800)).toBe("Nunito_800ExtraBold");
    expect(nomeDoPeso("Baloo 2", 700)).toBe("Baloo2_800ExtraBold");
    expect(nomeDoPeso("OpenDyslexic", 800)).toBe("OpenDyslexic_700Bold");
    expect(nomeDoPeso("Comic Sans", 400)).toBeUndefined();
  });

  it("no app, usa só o nome (o arquivo já tem o peso); na web, a família com o peso", () => {
    expect(estiloDaFonte("Outfit", 700)).toEqual({ fontFamily: "Outfit_700Bold" });
    expect(estiloDaFonteNaWeb("Outfit", 700)).toEqual({ fontFamily: '"Outfit", system-ui, sans-serif', fontWeight: "700" });
    expect(estiloDaFonteNaWeb("OpenDyslexic", 400).fontFamily).toContain('"Atkinson Hyperlegible"');
  });

  it("no iOS, centraliza a letra que é mais alta que a linha sem mudar o espaço do texto", () => {
    const ajuste = centralizarNaLinha({ fontFamily: "Baloo2_800ExtraBold", fontSize: 30, lineHeight: 33 })!;
    expect(ajuste.paddingTop).toBeCloseTo(15.06);
    expect(ajuste.paddingTop + ajuste.marginTop + ajuste.marginBottom).toBeCloseTo(0);
    expect(centralizarNaLinha({ fontFamily: "Baloo2_800ExtraBold", fontSize: 30, lineHeight: 33 }, 2)!.paddingTop).toBeCloseTo(30.12);
    expect(centralizarNaLinha({ fontFamily: "Nunito_400Regular", fontSize: 16, lineHeight: 24 })).toBeUndefined();
    expect(centralizarNaLinha({ fontFamily: "Outra", fontSize: 30, lineHeight: 33 })).toBeUndefined();
  });

  it("todo papel dos tokens cai numa família carregada, com o peso exato", () => {
    for (const modo of modos) {
      for (const fonte of fontesDeLeitura) {
        const estilos = [...Object.values(typeScale[modo]), ...(fonte === "padrao" ? [] : Object.values(readingTypeScale[fonte]))];
        for (const estilo of estilos) {
          const familia = familiaDoPapel(modo, estilo, fonte);
          expect(Object.keys(PESOS_DAS_FONTES), `${modo}/${fonte}: ${familia}`).toContain(familia);
          // As fontes de leitura só têm 400 e 700 (como no @fontsource da web): de 600 para cima, sai em 700
          const peso = fonte === "padrao" ? estilo.weight : estilo.weight >= 600 ? 700 : 400;
          expect(nomeDoPeso(familia, estilo.weight), `${familia} ${estilo.weight}`).toMatch(new RegExp(`_${peso}`));
        }
      }
    }
  });

  it("os pesos dos componentes (botão, selo, aviso) estão registrados", () => {
    const usados: [string, number][] = [
      [fontFamilies.atelie.title, 800],
      [fontFamilies.atelie.body, 800],
      [fontFamilies.laboratorio.body, 700],
      [fontFamilies.laboratorio.body, 600],
      [fontFamilies.laboratorio.title, 700],
      [fontFamilies.pais.body, 600],
    ];
    for (const [familia, peso] of usados) expect(nomeDoPeso(familia, peso)).toMatch(new RegExp(`_${peso}`));
  });
});

describe("ícones no React Native", () => {
  const contexto = { cores: resolveColors("claro"), habilidades: skillColors.claro };

  it("troca as variáveis CSS de style pela cor do tema, em atributos", () => {
    const svg = '<path d="M0 0" style="fill:var(--cor-marca-suave);stroke:var(--cor-icone-traco)" stroke-width="4"/>';
    expect(svgComCores(svg, contexto)).toBe('<path d="M0 0" fill="#E4DDFB" stroke="#272343" stroke-width="4"/>');
  });

  it("acompanha o tema escuro, o alto contraste e as cores de habilidade", () => {
    const svg = '<path style="stroke:var(--cor-icone-traco);fill:var(--habilidade-casa-suave)"/>';
    expect(svgComCores(svg, { cores: resolveColors("escuro", "alto"), habilidades: skillColors.escuro })).toBe(
      '<path stroke="#FFFFFF" fill="#3D2C18"/>',
    );
  });

  it("nenhum ícone fica com variável sem cor", () => {
    for (const [nome, icone] of Object.entries(ICONES)) {
      for (const desenho of [icone.atelie, icone.laboratorio]) {
        const convertido = svgComCores(desenho, contexto);
        expect(convertido, nome).not.toContain("var(");
        expect(convertido, nome).not.toContain("style=");
      }
    }
  });
});

describe("cores", () => {
  it("mistura 12% do texto sobre o fundo (toque do botão)", () => {
    expect(misturar("#FFFFFF", "#000000", 0.12)).toBe("#E0E0E0");
    expect(misturar("#5B4BDB", "#5B4BDB", 0.5)).toBe("#5B4BDB");
  });

  it("acrescenta a transparência no hexadecimal", () => {
    expect(comAlfa("#272343", 0.12)).toBe("#2723431F");
    expect(comAlfa("#FFFFFF", 0.3)).toBe("#FFFFFF4D");
  });
});

describe("campo de PIN", () => {
  it("diz quantos números faltam, sem pressa", () => {
    expect(mensagemDoPin(0, 4, "digitando")).toBe("Digite seus 4 números");
    expect(mensagemDoPin(2, 4, "digitando")).toBe("Faltam 2 números");
    expect(mensagemDoPin(3, 4, "digitando")).toBe("Falta 1 número");
    expect(mensagemDoPin(4, 4, "digitando")).toBe("Conferindo…");
  });

  it("o erro não culpa a criança", () => {
    expect(mensagemDoPin(4, 4, "erro")).toBe("Hmm, não é esse. Tente de novo, sem pressa.");
  });

  it("o leitor de tela ouve a quantidade, nunca os números", () => {
    expect(descricaoDoPin(1, 4)).toBe("1 de 4 números digitado");
    expect(descricaoDoPin(3, 4)).toBe("3 de 4 números digitados");
  });
});

describe("textos dos componentes de rotina", () => {
  it("conta o passo atual e fecha em todos feitos", () => {
    expect(tituloDoPasso(0, 5)).toBe("Passo 1 de 5");
    expect(tituloDoPasso(2, 5)).toBe("Passo 3 de 5");
    expect(tituloDoPasso(5, 5)).toBe("Todos os passos feitos");
  });

  it("usa o singular só para uma peça", () => {
    expect(textoDePecas(1)).toBe("1 peça");
    expect(textoDePecas(12)).toBe("12 peças");
  });

  // O carimbo do Ateliê fica em posição absoluta, contando que o cartão não tenha botão nem aviso
  it("nenhum estado com carimbo tem botão ou aviso", () => {
    for (const textos of Object.values(CARTAO_DE_TAREFA)) {
      if (textos.carimbo) expect(textos.acao ?? textos.aviso).toBeUndefined();
    }
  });
});
