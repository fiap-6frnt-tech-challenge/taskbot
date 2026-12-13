import type { Meta, StoryObj } from "@storybook/react-vite";
import { CartaoDeTarefa, type CartaoDeTarefaProps, type EstadoDoCartao } from "@taskbot/ui";
import "./componentes.css";

const estados: EstadoDoCartao[] = ["a_fazer", "em_andamento", "pausada", "pausada_ajuda", "aguardando", "em_revisao", "feita"];

/** Etapas feitas em cada estado, como no Figma. */
const FEITAS: Record<EstadoDoCartao, number> = { a_fazer: 0, em_andamento: 2, pausada: 2, pausada_ajuda: 2, aguardando: 5, em_revisao: 5, feita: 5 };

const atelie: Omit<CartaoDeTarefaProps, "estado" | "feitas"> = {
  titulo: "Escovar os dentes",
  icone: "escovaDeDentes",
  habilidade: "autocuidado",
  total: 5,
  passo: "Coloque a pasta na escova",
  duracao: "3 min",
  pecas: 2,
};

const laboratorio: Omit<CartaoDeTarefaProps, "estado" | "feitas"> = {
  titulo: "Revisar para a prova de ciências",
  icone: "livro",
  habilidade: "estudos",
  total: 5,
  pecas: 6,
  detalhe: "Prazo: qui, 18h · 25 min · Escola",
  nivel: { texto: "Estudos · Nv 2 · Beta", progresso: 0.6 },
};

const meta = {
  title: "Componentes/Cartão de tarefa",
  component: CartaoDeTarefa,
  tags: ["autodocs"],
  args: { ...atelie, ...laboratorio, titulo: atelie.titulo, estado: "em_andamento", feitas: 2 },
  argTypes: { estado: { control: "select", options: estados } },
  decorators: [
    (Story) => (
      <div className="historia-cartoes">
        <Story />
      </div>
    ),
  ],
} satisfies Meta<typeof CartaoDeTarefa>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = { globals: { modo: "atelie" } };

/**
 * A fazer, Em andamento, Pausada, Pediu ajuda, Aguardando (Enviado), Em revisão e Aprovado. O selo diz o
 * estado com símbolo e texto; o mascote e a fala são enfeite e ficam fora do leitor de tela.
 */
export const EstadosAtelie: Story = {
  globals: { modo: "atelie" },
  render: () => (
    <>
      {estados.map((estado) => (
        <CartaoDeTarefa key={estado} {...atelie} estado={estado} feitas={FEITAS[estado]} />
      ))}
    </>
  ),
};

/** Vidro, prazo, nível da habilidade e carimbo embaixo. */
export const EstadosLaboratorio: Story = {
  globals: { modo: "laboratorio" },
  render: () => (
    <>
      {estados.map((estado) => (
        <CartaoDeTarefa key={estado} {...laboratorio} estado={estado} feitas={FEITAS[estado]} />
      ))}
    </>
  ),
};

/** Modo simples: título e botão maiores (no Laboratório, o botão ocupa a largura). */
export const Grande: Story = {
  globals: { modo: "atelie" },
  render: () => <CartaoDeTarefa {...atelie} estado="a_fazer" feitas={0} grande />,
};

export const GrandeLaboratorio: Story = {
  globals: { modo: "laboratorio" },
  render: () => <CartaoDeTarefa {...laboratorio} estado="a_fazer" feitas={0} grande />,
};
