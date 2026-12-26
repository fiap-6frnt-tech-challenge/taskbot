import type { Meta, StoryObj } from "@storybook/react-vite";
import { ControleDeslizante } from "@taskbot/ui";
import { useState } from "react";
import "./componentes.css";

function Exemplo({ disabled }: { disabled?: boolean }) {
  const [valor, setValor] = useState(70);
  return (
    <div className="historia-coluna">
      <ControleDeslizante
        rotulo="Volume do app"
        descricao="Separado do volume do aparelho"
        valor={valor}
        formatar={(v) => `${v}%`}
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

/** Como em Preferências › Volume do app. */
export const Padrao: Story = {};

export const Desabilitado: Story = { args: { disabled: true } };

/** As setas mudam o valor, que aparece escrito ao lado (não só pela posição). */
export const Foco: Story = { play: async ({ userEvent }) => { await userEvent.tab(); } };
