import type { Meta, StoryObj } from "@storybook/react-vite";
import { Selecao } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Seleção",
  component: Selecao,
  tags: ["autodocs"],
  args: {
    rotulo: "Criança",
    defaultValue: "",
    children: (
      <>
        <option value="" disabled>
          Escolha uma criança
        </option>
        <option value="lia">Lia</option>
        <option value="theo">Theo</option>
      </>
    ),
  },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof Selecao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = { args: { dica: "A tarefa aparece no dia dela." } };

export const Preenchida: Story = { args: { defaultValue: "lia", dica: "A tarefa aparece no dia dela." } };

export const Erro: Story = { args: { erro: "Escolha para quem é a tarefa." } };

export const Desabilitada: Story = { args: { disabled: true, defaultValue: "lia", dica: "Só quem criou a família pode mudar." } };

export const Foco: Story = { args: { dica: "A tarefa aparece no dia dela." }, play: async ({ userEvent }) => { await userEvent.tab(); } };
