import type { Meta, StoryObj } from "@storybook/react-vite";
import { Botao, EstadoDaTela, Mascote } from "@taskbot/ui";

const meta = {
  title: "Componentes/Feedback/Estado da tela",
  component: EstadoDaTela,
  tags: ["autodocs"],
  args: { tipo: "vazio" },
} satisfies Meta<typeof EstadoDaTela>;

export default meta;
type Story = StoryObj<typeof meta>;

export const VazioAtelie: Story = {
  globals: { modo: "atelie" },
  args: {
    titulo: "Tudo feito por hoje!",
    texto: "Faísca agradece. Amanhã tem mais peças para montar.",
    ilustracao: <Mascote expressao="comemora" tamanho={120} />,
    acao: <Botao>Ver minha oficina</Botao>,
  },
};

export const VazioLaboratorio: Story = {
  globals: { modo: "laboratorio" },
  args: {
    titulo: "Missões do dia concluídas",
    texto: "Confira a árvore de habilidades.",
    ilustracao: <Mascote expressao="felizComCheck" tamanho={90} />,
    acao: <Botao>Abrir habilidades</Botao>,
  },
};

export const VazioPais: Story = {
  globals: { modo: "pais" },
  args: { titulo: "Tudo confirmado", texto: "Quando as crianças enviarem tarefas, elas aparecem aqui." },
};

export const SemItensPais: Story = {
  globals: { modo: "pais" },
  args: {
    tipo: "sem_itens",
    titulo: "Nenhuma tarefa ainda",
    texto: "Comece pela rotina da manhã: escovar os dentes e arrumar a mochila.",
    acao: <Botao>Criar primeira tarefa</Botao>,
  },
};

export const ErroAoCarregar: Story = { globals: { modo: "pais" }, args: { tipo: "erro", onTentarDeNovo: () => {} } };

export const SemConexao: Story = {
  globals: { modo: "atelie" },
  args: { tipo: "sem_conexao", ilustracao: <Mascote expressao="esperando" tamanho={120} />, acao: <Botao>Continuar</Botao> },
};
