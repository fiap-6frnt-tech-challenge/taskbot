import type { Meta, StoryObj } from "@storybook/react-vite";
import { CaixaDeSelecao } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Caixa de seleção",
  component: CaixaDeSelecao,
  tags: ["autodocs"],
  args: { rotulo: "A criança escolhe a ordem" },
} satisfies Meta<typeof CaixaDeSelecao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desmarcada: Story = {};

/** Marcada com ✓, não só com cor. */
export const Marcada: Story = { args: { defaultChecked: true } };

export const Desabilitada: Story = { args: { disabled: true } };

export const Foco: Story = { play: async ({ userEvent }) => { await userEvent.tab(); } };
