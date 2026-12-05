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

/** Na cor do trilho, com brilho lento (parado no baixo estímulo). Passou de 1 s, aparece o indicador. */
export const Lista: Story = { globals: { modo: "pais" } };

export const CartaoDeTarefa: Story = { args: { variante: "cartao" }, globals: { modo: "atelie" } };

export const IndicadorComTexto: Story = { name: "Indicador", render: () => <Indicador /> };
