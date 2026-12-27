import type { Meta, StoryObj } from "@storybook/react-vite";
import { CampoTexto } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Campo de texto",
  component: CampoTexto,
  tags: ["autodocs"],
  args: { rotulo: "E-mail", type: "email", placeholder: "nome@exemplo.com", dica: "Usamos só para entrar e para avisos." },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof CampoTexto>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Foco: borda da marca e anel ciano (use Tab). */
export const Padrao: Story = {};

export const Preenchido: Story = { args: { defaultValue: "ana@exemplo.com" } };

/** O erro vem com ícone e texto, não só com cor. */
export const Erro: Story = { args: { type: "text", defaultValue: "ana.exemplo.com", erro: "Falta o @ no e-mail." } };

/** Só a caixa apaga; o motivo fica legível. */
export const Desabilitado: Story = { args: { disabled: true, defaultValue: "ana@exemplo.com", dica: "Só quem criou a família pode mudar." } };

/** Borda da marca e anel de foco, com o Tab. */
export const Foco: Story = { play: async ({ userEvent }) => { await userEvent.tab(); } };
