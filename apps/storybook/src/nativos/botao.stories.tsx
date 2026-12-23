import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { Botao, Icone, Texto, type EstiloBotao, type TamanhoBotao } from "@taskbot/ui-native";
import { View } from "react-native";
import { Coluna, comPreferencias, Linha } from "./nativo";

const estilos: EstiloBotao[] = ["primario", "suave", "fantasma", "neutro"];
const tamanhos: TamanhoBotao[] = ["mini", "padrao", "grande"];

/** O mesmo `Botao` que roda no app, renderizado com react-native-web. Mesmas props do botão web. */
const meta = {
  title: "Nativos/Botão",
  component: Botao,
  tags: ["autodocs"],
  decorators: [comPreferencias],
  args: { children: "Concluir", estilo: "primario", tamanho: "padrao", icone: <Icone nome="check" /> },
  argTypes: {
    estilo: { control: "inline-radio", options: estilos },
    tamanho: { control: "inline-radio", options: tamanhos },
    icone: { control: false },
  },
} satisfies Meta<typeof Botao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** Tamanho (linhas) × estilo (colunas), como no Figma. */
const grade = () => (
  <Coluna largura={900}>
    {tamanhos.map((tamanho) => (
      <Linha key={tamanho}>
        {estilos.map((estilo) => (
          <Botao key={estilo} estilo={estilo} tamanho={tamanho} icone={<Icone nome="check" />}>
            Concluir
          </Botao>
        ))}
      </Linha>
    ))}
  </Coluna>
);

/** Baloo 2, raio de 16 px (22 px no Grande) e degrau no Primário. */
export const Atelie: Story = { render: grade, globals: { modo: "atelie" } };

/** Outfit 700, raio de 8 px, sem degrau. */
export const Laboratorio: Story = { render: grade, globals: { modo: "laboratorio" } };

/** Inter 600, raio de 14 px, sem degrau. */
export const Pais: Story = { render: grade, globals: { modo: "pais" } };

/**
 * Desabilitado (45%, sem sombra, com o motivo por perto) e carregando (giro no lugar do ícone,
 * verbo no gerúndio; o TalkBack ouve "ocupado"). O Mini tem 38 px e área de toque de 48 px.
 */
export const Estados: Story = {
  render: () => (
    <Linha>
      <View>
        <Botao disabled accessibilityHint="Preencha o nome da tarefa.">
          Salvar
        </Botao>
        <Texto papel="legenda" cor="textoSuave">
          Preencha o nome da tarefa.
        </Texto>
      </View>
      <Botao carregando>Salvando…</Botao>
      <Botao estilo="suave" carregando>
        Enviando…
      </Botao>
      <Botao tamanho="mini">Mini</Botao>
    </Linha>
  ),
};

/** Com teclado (ou controle) no app, e com Tab aqui: o mesmo anel da web, só pelo teclado. */
export const Foco: Story = { play: async ({ userEvent }) => { await userEvent.tab(); } };
