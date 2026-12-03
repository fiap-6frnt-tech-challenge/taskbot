import type { Meta, StoryObj } from "@storybook/react-vite";
import { AreaDeTexto } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Área de texto",
  component: AreaDeTexto,
  tags: ["autodocs"],
  args: { rotulo: "Recado para a criança", placeholder: "Opcional" },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof AreaDeTexto>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const ComErro: Story = { args: { erro: "O recado tem no máximo 200 caracteres." } };

export const Desabilitado: Story = { args: { disabled: true, dica: "Só o responsável que criou a tarefa muda o recado." } };
