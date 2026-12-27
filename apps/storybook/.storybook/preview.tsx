import "@fontsource/baloo-2/800.css";
import "@fontsource/nunito/400.css";
import "@fontsource/nunito/600.css";
import "@fontsource/nunito/700.css";
import "@fontsource/nunito/800.css";
import "@fontsource/space-grotesk/500.css";
import "@fontsource/space-grotesk/700.css";
import "@fontsource/outfit/400.css";
import "@fontsource/outfit/600.css";
import "@fontsource/outfit/700.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import "@fontsource/opendyslexic/400.css";
import "@fontsource/opendyslexic/700.css";
import "./preview.css";

import type { Decorator, Preview } from "@storybook/react-vite";
import { toCss } from "@taskbot/design-tokens";

// Mesmas variáveis CSS que a web recebe no layout
const tokens = document.querySelector<HTMLStyleElement>("style[data-tokens]") ?? document.createElement("style");
tokens.dataset.tokens = "";
tokens.textContent = toCss();
document.head.append(tokens);

function setAttribute(name: string, value: string | undefined) {
  if (value === undefined) document.documentElement.removeAttribute(name);
  else document.documentElement.setAttribute(name, value);
}

/**
 * Na página de docs, todas as histórias dividem o mesmo <html>. Por isso as preferências vão num
 * <div> por história, juntando a barra (globals) com o que a história fixa (storyGlobals).
 * O nível de fonte fica no <html>, porque o rem depende da raiz.
 */
const withPreferences: Decorator = (Story, { globals, storyGlobals }) => {
  const g = { ...globals, ...storyGlobals };
  setAttribute("data-tema", globals.tema === "sistema" ? undefined : globals.tema);
  setAttribute("data-contraste", globals.contraste === "alto" ? "alto" : undefined);
  setAttribute("data-fonte-nivel", g.nivelFonte);
  return (
    <div
      className="historia-preferencias"
      data-modo={g.modo}
      data-tema={g.tema === "sistema" ? undefined : g.tema}
      data-contraste={g.contraste === "alto" ? "alto" : undefined}
      data-fonte={g.fonte === "padrao" ? undefined : g.fonte}
      data-baixo-estimulo={g.baixoEstimulo === "sim" ? "true" : undefined}
    >
      <Story />
    </div>
  );
};

const preview: Preview = {
  decorators: [withPreferences],
  globalTypes: {
    modo: {
      description: "Área da interface",
      toolbar: {
        title: "Modo",
        icon: "user",
        dynamicTitle: true,
        items: [
          { value: "atelie", title: "Ateliê (6–10)" },
          { value: "laboratorio", title: "Laboratório (11–18)" },
          { value: "pais", title: "Área dos pais" },
        ],
      },
    },
    tema: {
      description: "Tema de cores",
      toolbar: {
        title: "Tema",
        icon: "mirror",
        dynamicTitle: true,
        items: [
          { value: "sistema", title: "Tema do sistema" },
          { value: "claro", title: "Claro" },
          { value: "escuro", title: "Escuro" },
        ],
      },
    },
    contraste: {
      description: "Contraste",
      toolbar: {
        title: "Contraste",
        icon: "contrast",
        dynamicTitle: true,
        items: [
          { value: "padrao", title: "Contraste padrão" },
          { value: "alto", title: "Alto contraste" },
        ],
      },
    },
    fonte: {
      description: "Fonte de leitura",
      toolbar: {
        title: "Fonte",
        icon: "paragraph",
        dynamicTitle: true,
        items: [
          { value: "padrao", title: "Fonte da área" },
          { value: "leitura_facilitada", title: "Leitura facilitada" },
          { value: "dislexia", title: "Dislexia" },
        ],
      },
    },
    nivelFonte: {
      description: "Tamanho da fonte",
      toolbar: {
        title: "Tamanho",
        icon: "zoom",
        dynamicTitle: true,
        items: [
          { value: "1", title: "A (100%)" },
          { value: "2", title: "A+ (112,5%)" },
          { value: "3", title: "A++ (125%)" },
          { value: "4", title: "A+++ (140%)" },
        ],
      },
    },
    baixoEstimulo: {
      description: "Baixo estímulo",
      toolbar: {
        title: "Baixo estímulo",
        icon: "lightning",
        dynamicTitle: true,
        items: [
          { value: "nao", title: "Movimento normal" },
          { value: "sim", title: "Baixo estímulo" },
        ],
      },
    },
  },
  initialGlobals: {
    modo: "pais",
    tema: "claro",
    contraste: "padrao",
    fonte: "padrao",
    nivelFonte: "1",
    baixoEstimulo: "nao",
  },
  parameters: {
    layout: "padded",
    backgrounds: { disable: true },
    options: {
      storySort: {
        order: [
          "Fundamentos",
          ["Introdução", "Acessibilidade", "Cores", "Tipografia", "Espaço, raio e sombra", "Movimento e som"],
          "Componentes",
          ["Web × Nativo", "Botão", "Selo de status", "Etiqueta de habilidade", "Carimbo", "Barra de etapas", "Alternador segmentado", "Controle deslizante", "Formulários", "Feedback"],
          "Nativos",
          ["Botão", "Selos, etiquetas e etapas", "Formulários", "Feedback", "Texto e ícones"],
          "Exemplos",
        ],
      },
    },
  },
};

export default preview;
