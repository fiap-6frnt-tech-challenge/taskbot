import type { Meta, StoryObj } from "@storybook/react-vite";
import { Opcao } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Opção",
  component: Opcao,
  tags: ["autodocs"],
  args: { rotulo: "Responsável confirma", name: "confirmacao" },
} satisfies Meta<typeof Opcao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desmarcada: Story = {};

/** Marcada com ponto. */
export const Marcada: Story = { args: { defaultChecked: true } };

export const Desabilitada: Story = { args: { disabled: true } };

/** Várias opções com o mesmo `name` num `fieldset`: as setas trocam a escolha. */
export const Grupo: Story = {
  render: () => (
    <fieldset className="historia-grupo">
      <legend className="historia-legenda">Como a tarefa é confirmada</legend>
      <Opcao name="nivel" value="automatica" rotulo="Automática" defaultChecked />
      <Opcao name="nivel" value="responsavel" rotulo="Responsável confirma" />
    </fieldset>
  ),
};

export const Foco: Story = { play: async ({ userEvent }) => { await userEvent.tab(); } };
