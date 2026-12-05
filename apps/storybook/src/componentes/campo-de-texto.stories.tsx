import type { Meta, StoryObj } from "@storybook/react-vite";
import { CampoTexto } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Campo de texto",
  component: CampoTexto,
  tags: ["autodocs"],
  args: { rotulo: "Nome da tarefa", placeholder: "Ex.: arrumar a mochila" },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof CampoTexto>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

export const ComDica: Story = { args: { dica: "Use um verbo: a criança lê isso no Meu dia." } };

/** O erro vem com ícone e texto, não só com cor. */
export const ComErro: Story = { args: { defaultValue: "", erro: "Escreva o nome da tarefa." } };

/** 60% de opacidade e o motivo na dica. */
export const Desabilitado: Story = {
  args: { disabled: true, defaultValue: "Escovar os dentes", dica: "Tarefas da escola são editadas na agenda." },
};
