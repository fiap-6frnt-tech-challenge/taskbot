import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { Botao, ProvedorDePreferencias, type EstiloBotao, type NivelFonte, type TamanhoBotao } from "@taskbot/ui-native";
import { View } from "react-native";

const estilos: EstiloBotao[] = ["primario", "suave", "fantasma", "neutro"];
const tamanhos: TamanhoBotao[] = ["mini", "padrao", "grande"];

/** SPIKE C — o mesmo Botão de @taskbot/ui-native que roda no app, renderizado com react-native-web. */
const meta = {
  title: "Nativos/Botão",
  component: Botao,
  tags: ["autodocs"],
  args: { children: "Começar", estilo: "primario", tamanho: "padrao" },
  argTypes: {
    estilo: { control: "inline-radio", options: estilos },
    tamanho: { control: "inline-radio", options: tamanhos },
  },
  decorators: [
    (Story, { globals }) => (
      <ProvedorDePreferencias
        valor={{
          modo: globals.modo,
          tema: globals.tema === "escuro" ? "escuro" : "claro",
          contraste: globals.contraste === "alto" ? "alto" : "padrao",
          fonte: globals.fonte,
          nivelFonte: Number(globals.nivelFonte) as NivelFonte,
        }}
      >
        <Story />
      </ProvedorDePreferencias>
    ),
  ],
} satisfies Meta<typeof Botao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const EstilosETamanhos: Story = {
  render: () => (
    <View style={{ gap: 16 }}>
      {estilos.map((estilo) => (
        <View key={estilo} style={{ flexDirection: "row", gap: 16, alignItems: "center" }}>
          {tamanhos.map((tamanho) => (
            <Botao key={tamanho} estilo={estilo} tamanho={tamanho}>
              {`${estilo} ${tamanho}`}
            </Botao>
          ))}
        </View>
      ))}
    </View>
  ),
};

export const Carregando: Story = { args: { carregando: true, children: "Enviando" } };
export const Desabilitado: Story = { args: { disabled: true } };
