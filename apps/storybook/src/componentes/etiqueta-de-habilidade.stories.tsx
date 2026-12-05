import type { Meta, StoryObj } from "@storybook/react-vite";
import { EtiquetaHabilidade } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Etiqueta de habilidade",
  component: EtiquetaHabilidade,
  tags: ["autodocs"],
  args: { habilidade: "estudos" },
} satisfies Meta<typeof EtiquetaHabilidade>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const Todas: Story = {
  render: () => (
    <div className="historia-linha">
      <EtiquetaHabilidade habilidade="estudos" />
      <EtiquetaHabilidade habilidade="organizacao" />
      <EtiquetaHabilidade habilidade="autocuidado" />
      <EtiquetaHabilidade habilidade="casa" />
    </div>
  ),
};
