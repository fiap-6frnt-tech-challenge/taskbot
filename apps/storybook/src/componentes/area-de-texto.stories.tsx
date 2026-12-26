import type { Meta, StoryObj } from "@storybook/react-vite";
import { AreaDeTexto } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Área de texto",
  component: AreaDeTexto,
  tags: ["autodocs"],
  args: { rotulo: "Etapas (uma por linha)", placeholder: "Ex.: Pegar o caderno" },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof AreaDeTexto>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const Preenchida: Story = { args: { defaultValue: "Pegar caderno e lápis\nLer o enunciado com calma" } };

export const Erro: Story = { args: { defaultValue: "", erro: "Escreva ao menos uma etapa." } };

export const Foco: Story = { play: async ({ userEvent }) => { await userEvent.tab(); } };
