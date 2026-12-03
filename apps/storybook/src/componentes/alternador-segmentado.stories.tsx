import type { Meta, StoryObj } from "@storybook/react-vite";
import { AlternadorSegmentado } from "@taskbot/ui";
import { useState } from "react";
import "./componentes.css";

function Exemplo({ opcoes, ocultarLegenda }: { opcoes: string[]; ocultarLegenda?: boolean }) {
  const [valor, setValor] = useState(opcoes[0] ?? "");
  return (
    <div className="historia-coluna">
      <AlternadorSegmentado
        legenda="Período"
        opcoes={opcoes.map((o) => ({ valor: o, rotulo: o }))}
        valor={valor}
        onMudar={setValor}
        ocultarLegenda={ocultarLegenda}
      />
    </div>
  );
}

const meta = {
  title: "Componentes/Alternador segmentado",
  component: Exemplo,
  tags: ["autodocs"],
  args: { opcoes: ["Manhã", "Tarde", "Noite"] },
} satisfies Meta<typeof Exemplo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Tab entra no grupo; as setas trocam a opção. */
export const TresOpcoes: Story = {};

export const DuasOpcoes: Story = { args: { opcoes: ["Semana", "Mês"] } };

export const QuatroOpcoes: Story = { args: { opcoes: ["A", "A+", "A++", "A+++"] } };

export const LegendaOculta: Story = { args: { ocultarLegenda: true } };
