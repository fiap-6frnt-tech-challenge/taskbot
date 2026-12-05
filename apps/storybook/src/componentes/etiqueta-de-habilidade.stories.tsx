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

const todas = () => (
  <div className="historia-linha">
    <EtiquetaHabilidade habilidade="estudos" />
    <EtiquetaHabilidade habilidade="organizacao" />
    <EtiquetaHabilidade habilidade="autocuidado" />
    <EtiquetaHabilidade habilidade="casa" />
  </div>
);

/** Ícone Duotone do Ateliê e pílula. */
export const Atelie: Story = { render: todas, globals: { modo: "atelie" } };

/** Ícone de traço do Laboratório e raio de 8 px. */
export const Laboratorio: Story = { render: todas, globals: { modo: "laboratorio" } };
