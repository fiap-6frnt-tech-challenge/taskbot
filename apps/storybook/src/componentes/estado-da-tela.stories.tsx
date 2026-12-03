import type { Meta, StoryObj } from "@storybook/react-vite";
import { Botao, EstadoDaTela } from "@taskbot/ui";

const meta = {
  title: "Componentes/Feedback/Estado da tela",
  component: EstadoDaTela,
  tags: ["autodocs"],
  args: { tipo: "vazio" },
} satisfies Meta<typeof EstadoDaTela>;

export default meta;
type Story = StoryObj<typeof meta>;

/** O texto muda por modo; a ilustração cresce no Ateliê. */
export const Vazio: Story = {
  args: {
    titulo: "Dia livre!",
    texto: "Nenhuma tarefa para hoje. Que tal visitar a oficina?",
  },
};

export const SemItens: Story = {
  args: {
    tipo: "sem_itens",
    texto: "Nenhuma tarefa com esse filtro. Tente outra habilidade.",
    acao: <Botao estilo="suave">Limpar filtros</Botao>,
  },
};

export const ErroAoCarregar: Story = {
  args: { tipo: "erro", texto: "A conexão caiu no meio do caminho.", onTentarDeNovo: () => {} },
};

export const SemConexao: Story = {
  args: { tipo: "sem_conexao", texto: "Pode continuar a tarefa. A gente envia quando a internet voltar." },
};
