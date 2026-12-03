import type { Meta, StoryObj } from "@storybook/react-vite";
import { Selecao } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Seleção",
  component: Selecao,
  tags: ["autodocs"],
  args: {
    rotulo: "Habilidade",
    children: (
      <>
        <option value="estudos">Estudos</option>
        <option value="organizacao">Organização</option>
        <option value="autocuidado">Autocuidado</option>
        <option value="casa">Casa</option>
      </>
    ),
  },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof Selecao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const ComErro: Story = { args: { erro: "Escolha uma habilidade." } };

export const Desabilitado: Story = { args: { disabled: true, dica: "A habilidade não muda depois da primeira conclusão." } };
