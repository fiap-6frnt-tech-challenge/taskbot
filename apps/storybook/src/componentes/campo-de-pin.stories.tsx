import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { CampoDePin } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Campo de PIN",
  component: CampoDePin,
  tags: ["autodocs"],
  args: { rotulo: "PIN de Lia", dica: "4 números que ela vai digitar para entrar.", valor: "", onMudar: () => {} },
  render: function Render(args) {
    const [valor, setValor] = useState(args.valor);
    return <CampoDePin {...args} valor={valor} onMudar={setValor} />;
  },
  decorators: [(Story) => <div className="historia-coluna"><Story /></div>],
} satisfies Meta<typeof CampoDePin>;

export default meta;
type Story = StoryObj<typeof meta>;

/** O responsável digita no teclado; a criança usa o teclado numérico do app. */
export const Padrao: Story = {};

export const Digitando: Story = { args: { valor: "12" } };

export const Pronto: Story = { args: { valor: "1234" } };

export const Erro: Story = { args: { valor: "12", erro: "Use 4 números." } };

export const Foco: Story = { play: async ({ userEvent }) => { await userEvent.tab(); } };
