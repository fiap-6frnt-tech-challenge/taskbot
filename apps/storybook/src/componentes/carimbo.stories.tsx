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

const todos = () => (
  <div className="historia-linha">
    <Carimbo tipo="aprovado" />
    <Carimbo tipo="concluido" />
    <Carimbo tipo="enviado" />
    <Carimbo tipo="desbloqueado" />
  </div>
);

/** Aprovado (responsável), Concluído (automática), Enviado (espera um responsável) e Desbloqueado (conquista no Laboratório). */
export const Atelie: Story = { render: todos, globals: { modo: "atelie" } };

export const Laboratorio: Story = { render: todos, globals: { modo: "laboratorio" } };
