import type { Meta, StoryObj } from "@storybook/react-vite";
import { Selo, SeloPeca, SeloStatus, type StatusTarefa } from "@taskbot/ui";
import "./componentes.css";

const status: StatusTarefa[] = [
  "feita",
  "aguardando",
  "a_fazer",
  "em_andamento",
  "pausada",
  "pausada_ajuda",
  "em_revisao",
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

/** Na ordem do Figma. Adiada, Cancelada e Não realizada só aparecem para os responsáveis. */
export const Todos: Story = {
  render: () => (
    <div className="historia-linha">
      {status.map((s) => (
        <SeloStatus key={s} status={s} />
      ))}
      <SeloPeca quantidade={1} />
    </div>
  ),
};

/** O mesmo desenho para estados fora da rotina, como convites e compromissos. */
export const Avulso: Story = {
  render: () => (
    <div className="historia-linha">
      <Selo tom="feito">Ativo</Selo>
      <Selo tom="aguardando">Convite enviado</Selo>
      <Selo>Convite vencido</Selo>
    </div>
  ),
};

export const Atelie: Story = { ...Todos, globals: { modo: "atelie" } };

export const Laboratorio: Story = { ...Todos, globals: { modo: "laboratorio" } };
