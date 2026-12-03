import type { Meta, StoryObj } from "@storybook/react-vite";
import { Botao, type EstiloBotao, type TamanhoBotao } from "@taskbot/ui";
import "./componentes.css";

const estilos: EstiloBotao[] = ["primario", "suave", "fantasma", "neutro"];
const tamanhos: TamanhoBotao[] = ["mini", "padrao", "grande"];

const meta = {
  title: "Componentes/Botão",
  component: Botao,
  tags: ["autodocs"],
  args: { children: "Começar", estilo: "primario", tamanho: "padrao" },
  argTypes: {
    estilo: { control: "inline-radio", options: estilos },
    tamanho: { control: "inline-radio", options: tamanhos },
  },
} satisfies Meta<typeof Botao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** Estilo × tamanho. O raio, a fonte e o degrau do Ateliê seguem o modo da barra. */
export const EstilosETamanhos: Story = {
  render: () => (
    <div className="historia-coluna">
      {estilos.map((estilo) => (
        <div key={estilo} className="historia-linha">
          {tamanhos.map((tamanho) => (
            <Botao key={tamanho} estilo={estilo} tamanho={tamanho}>
              {estilo} {tamanho}
            </Botao>
          ))}
        </div>
      ))}
    </div>
  ),
};

/** Desabilitado com o motivo por perto, e carregando (mantém o foco e ignora cliques). */
export const Estados: Story = {
  render: () => (
    <div className="historia-coluna">
      <div>
        <Botao disabled aria-describedby="motivo">
          Aprovar
        </Botao>
        <p id="motivo" className="historia-rotulo">
          Escolha ao menos uma tarefa para aprovar.
        </p>
      </div>
      <div className="historia-linha">
        <Botao carregando>Salvando</Botao>
        <Botao estilo="neutro" carregando>
          Enviando
        </Botao>
      </div>
    </div>
  ),
};
