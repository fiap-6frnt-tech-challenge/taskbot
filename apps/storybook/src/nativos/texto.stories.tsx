import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { Botao, Cartao, Icone, Logo, Mascote, Texto, type NomeIcone } from "@taskbot/ui-native";
import { Coluna, comPreferencias, Linha } from "./nativo";

/**
 * Texto escalável: token × nível (A–A+++) × escala do sistema. Troque "Tamanho" e "Fonte" na barra.
 * No app, a escala do sistema (Configurações → Tamanho da fonte) multiplica por cima, sem limite.
 */
const meta = {
  title: "Nativos/Texto e ícones",
  component: Texto,
  tags: ["autodocs"],
  decorators: [comPreferencias],
  args: { children: "Tire tudo da mochila, separe o que é de hoje e guarde o estojo.", papel: "corpo" },
} satisfies Meta<typeof Texto>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** O cartão do Spike C (358 px de largura, como no Figma): com A+++, o texto quebra linha e nada é cortado. */
export const CartaoDeTarefa: Story = {
  globals: { modo: "atelie", nivelFonte: "4" },
  render: () => (
    <Cartao style={{ maxWidth: 358, gap: 12 }}>
      <Texto papel="titulo1">Arrumar a mochila</Texto>
      <Texto>Tire tudo da mochila, separe o que é de hoje e guarde o estojo.</Texto>
      <Texto papel="legenda" cor="textoSuave">
        07:25 · 5 min · 3 peças
      </Texto>
      <Botao tamanho="grande">Começar</Botao>
    </Cartao>
  ),
};

/** Acentos do português na OpenDyslexic (no app, o OTF atual do site oficial; aqui, o @fontsource). */
export const Dislexia: Story = {
  globals: { modo: "atelie", fonte: "dislexia" },
  render: () => (
    <Coluna>
      <Texto papel="titulo1">Lição de matemática</Texto>
      <Texto>Ação, atenção, nível, você, avó, pão, maçã e índio: acentos no lugar.</Texto>
    </Coluna>
  ),
};

const icones: NomeIcone[] = ["check", "sino", "peca", "ajuda", "duvida", "ferramentas", "dificil", "caixaDeFerramentas", "conversa", "livro", "calendario", "escovaDeDentes", "louca"];

/** Ícones Duotone (desenho do Ateliê no Ateliê; do Laboratório nas outras áreas), com as cores do tema. */
export const Icones: Story = {
  render: () => (
    <Linha>
      {icones.map((nome) => (
        <Icone key={nome} nome={nome} tamanho={48} />
      ))}
    </Linha>
  ),
};

/** Faísca, com texto alternativo para o TalkBack. */
export const Mascotes: Story = {
  render: () => (
    <Linha>
      <Mascote expressao="feliz" tamanho={90} />
      <Mascote expressao="pediuAjuda" tamanho={90} />
      <Mascote expressao="comemoraComFaiscas" tamanho={90} />
    </Linha>
  ),
};

/** Logo do app: símbolo e palavra; a palavra segue a cor do texto (tema escuro). Lido como "TaskBot". */
export const LogoDoApp: Story = {
  globals: { modo: "pais" },
  render: () => (
    <Linha>
      <Logo />
      <Logo altura={34} />
    </Linha>
  ),
};
