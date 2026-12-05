import type { Meta, StoryObj } from "@storybook/react-vite";
import { CaixaDeSelecao } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Caixa de seleção",
  component: CaixaDeSelecao,
  tags: ["autodocs"],
  args: { rotulo: "Pedir confirmação do responsável" },
} satisfies Meta<typeof CaixaDeSelecao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const Marcada: Story = { args: { defaultChecked: true } };

export const ComDescricao: Story = { args: { descricao: "A tarefa vai para a fila antes de contar." } };

export const Desabilitada: Story = { args: { disabled: true, descricao: "Disponível depois de criar a criança." } };
