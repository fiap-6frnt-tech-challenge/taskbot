import type { Meta, StoryObj } from "@storybook/react-vite";
import { Carimbo } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Carimbo",
  component: Carimbo,
  tags: ["autodocs"],
  args: { tipo: "aprovado" },
} satisfies Meta<typeof Carimbo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** Enviado (espera um responsável), Concluído (automática) e Aprovado (responsável). */
export const Todos: Story = {
  render: () => (
    <div className="historia-linha">
      <Carimbo tipo="enviado" />
      <Carimbo tipo="concluido" />
      <Carimbo tipo="aprovado" />
    </div>
  ),
};
