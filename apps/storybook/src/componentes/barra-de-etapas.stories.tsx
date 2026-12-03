import type { Meta, StoryObj } from "@storybook/react-vite";
import { BarraDeEtapas } from "@taskbot/ui";

const meta = {
  title: "Componentes/Barra de etapas",
  component: BarraDeEtapas,
  tags: ["autodocs"],
  args: { atual: 3, total: 5 },
  argTypes: { atual: { control: { type: "range", min: 1, max: 8 } }, total: { control: { type: "range", min: 2, max: 8 } } },
} satisfies Meta<typeof BarraDeEtapas>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const PrimeiroPasso: Story = { args: { atual: 1, total: 4 } };

export const UltimoPasso: Story = { args: { atual: 4, total: 4 } };
