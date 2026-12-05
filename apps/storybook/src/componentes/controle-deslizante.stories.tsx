import type { Meta, StoryObj } from "@storybook/react-vite";
import { ControleDeslizante } from "@taskbot/ui";
import { useState } from "react";
import "./componentes.css";

function Exemplo({ disabled }: { disabled?: boolean }) {
  const [valor, setValor] = useState(15);
  return (
    <div className="historia-coluna">
      <ControleDeslizante
        rotulo="Tempo da tarefa"
        min={5}
        max={60}
        step={5}
        valor={valor}
        formatar={(v) => `${v} min`}
        onChange={(e) => setValor(e.currentTarget.valueAsNumber)}
        disabled={disabled}
      />
    </div>
  );
}

const meta = {
  title: "Componentes/Controle deslizante",
  component: Exemplo,
  tags: ["autodocs"],
} satisfies Meta<typeof Exemplo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const Desabilitado: Story = { args: { disabled: true } };
