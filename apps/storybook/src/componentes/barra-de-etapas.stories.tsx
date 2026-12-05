import type { Meta, StoryObj } from "@storybook/react-vite";
import { BarraDeEtapas } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Barra de etapas",
  component: BarraDeEtapas,
  tags: ["autodocs"],
  args: { feitas: 3, total: 5 },
  argTypes: { feitas: { control: { type: "range", min: 0, max: 8 } }, total: { control: { type: "range", min: 2, max: 8 } } },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof BarraDeEtapas>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** De 0 a 5 de 5: feitas cheias, a atual com contorno. */
const todas = () => (
  <div className="historia-coluna">
    {[0, 1, 2, 3, 4, 5].map((feitas) => (
      <BarraDeEtapas key={feitas} feitas={feitas} total={5} />
    ))}
  </div>
);

export const Atelie: Story = { render: todas, globals: { modo: "atelie" } };

export const Laboratorio: Story = { render: todas, globals: { modo: "laboratorio" } };
