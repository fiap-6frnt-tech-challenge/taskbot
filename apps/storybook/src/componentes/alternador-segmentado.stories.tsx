import type { Meta, StoryObj } from "@storybook/react-vite";
import { AlternadorSegmentado } from "@taskbot/ui";
import { useState } from "react";
import "./componentes.css";

function Exemplo({ legenda, descricao, opcoes, compacto }: { legenda: string; descricao?: string; opcoes: string[]; compacto?: boolean }) {
  const [valor, setValor] = useState(opcoes[0] ?? "");
  return (
    <AlternadorSegmentado
      legenda={legenda}
      descricao={descricao}
      opcoes={opcoes.map((o) => ({ valor: o, rotulo: o }))}
      valor={valor}
      onMudar={setValor}
      compacto={compacto}
    />
  );
}

const meta = {
  title: "Componentes/Alternador segmentado",
  component: Exemplo,
  tags: ["autodocs"],
  args: { legenda: "Tamanho da fonte", descricao: "4 níveis, somados à escala do sistema", opcoes: ["A", "A+", "A++", "A+++"] },
} satisfies Meta<typeof Exemplo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Como em Preferências. Tab entra no grupo; as setas trocam a opção. */
export const QuatroOpcoes: Story = {};

export const TresOpcoes: Story = { args: { legenda: "Tema", descricao: undefined, opcoes: ["Sistema", "Claro", "Escuro"] } };

export const DuasOpcoes: Story = { args: { legenda: "Contraste", descricao: undefined, opcoes: ["Padrão", "Alto"] } };

/** Segmentos iguais na largura toda e rótulo menor, como a autonomia na fila de confirmação. */
export const Compacto: Story = {
  globals: { modo: "pais" },
  args: { legenda: "Como foi feita", descricao: undefined, opcoes: ["Fez sozinho", "Com lembrete", "Com ajuda"], compacto: true },
};
