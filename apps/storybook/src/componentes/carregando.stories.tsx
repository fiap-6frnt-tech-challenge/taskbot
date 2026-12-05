import type { Meta, StoryObj } from "@storybook/react-vite";
import { Esqueleto, Indicador } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Feedback/Carregando",
  component: Esqueleto,
  tags: ["autodocs"],
  args: { variante: "lista", linhas: 3 },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof Esqueleto>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Na cor do trilho; "Carregando…" aparece depois de 1 s. No baixo estímulo, não brilha. */
export const Lista: Story = {};

export const CartaoDeTarefa: Story = { args: { variante: "cartao" } };

export const IndicadorGiro: Story = { name: "Indicador", render: () => <Indicador /> };
