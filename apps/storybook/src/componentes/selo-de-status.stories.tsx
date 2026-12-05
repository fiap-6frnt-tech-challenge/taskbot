import type { Meta, StoryObj } from "@storybook/react-vite";
import { SeloStatus, type StatusTarefa } from "@taskbot/ui";
import "./componentes.css";

const status: StatusTarefa[] = [
  "a_fazer",
  "em_andamento",
  "pausada",
  "pausada_ajuda",
  "aguardando",
  "em_revisao",
  "feita",
  "adiada",
  "cancelada",
  "nao_realizada",
];

const meta = {
  title: "Componentes/Selo de status",
  component: SeloStatus,
  tags: ["autodocs"],
  args: { status: "aguardando" },
  argTypes: { status: { control: "select", options: status } },
} satisfies Meta<typeof SeloStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** Estados gravados e, por último, as situações neutras que só os responsáveis veem. */
export const Todos: Story = {
  render: () => (
    <div className="historia-linha">
      {status.map((s) => (
        <SeloStatus key={s} status={s} />
      ))}
      <SeloStatus status="adiada" texto="Adiada para sex" />
    </div>
  ),
};
