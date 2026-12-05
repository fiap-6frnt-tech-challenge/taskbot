import type { Meta, StoryObj } from "@storybook/react-vite";
import { Opcao } from "@taskbot/ui";
import "./componentes.css";

const meta = {
  title: "Componentes/Formulários/Opção",
  component: Opcao,
  tags: ["autodocs"],
  args: { rotulo: "Automática", name: "confirmacao" },
} satisfies Meta<typeof Opcao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** Várias opções com o mesmo `name` num `fieldset`: as setas trocam a escolha. */
export const Grupo: Story = {
  render: () => (
    <fieldset className="historia-coluna" style={{ border: 0, padding: 0 }}>
      <legend style={{ fontWeight: 700 }}>Como a tarefa é confirmada</legend>
      <Opcao name="nivel" value="automatica" rotulo="Automática" descricao="Conta assim que a criança toca em Terminei." defaultChecked />
      <Opcao name="nivel" value="responsavel" rotulo="Responsável confirma" descricao="Vai para a fila de confirmação." />
      <Opcao name="nivel" value="foto" rotulo="Enviar foto" descricao="Em breve." disabled />
    </fieldset>
  ),
};
