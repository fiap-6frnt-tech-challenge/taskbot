import type { Meta, StoryObj } from "@storybook/react-vite";
import { Botao, Icone, type EstiloBotao, type TamanhoBotao } from "@taskbot/ui";
import "./componentes.css";

const estilos: EstiloBotao[] = ["primario", "suave", "fantasma", "neutro"];
const tamanhos: TamanhoBotao[] = ["mini", "padrao", "grande"];

const meta = {
  title: "Componentes/Botão",
  component: Botao,
  tags: ["autodocs"],
  args: { children: "Concluir", estilo: "primario", tamanho: "padrao", icone: <Icone nome="check" /> },
  argTypes: {
    estilo: { control: "inline-radio", options: estilos },
    tamanho: { control: "inline-radio", options: tamanhos },
    icone: { control: false },
  },
} satisfies Meta<typeof Botao>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** Tamanho (linhas) × estilo (colunas), como no Figma. Fonte, raio e degrau seguem o modo da barra. */
export const EstilosETamanhos: Story = {
  render: () => (
    <div className="historia-coluna historia-larga">
      {tamanhos.map((tamanho) => (
        <div key={tamanho} className="historia-linha">
          {estilos.map((estilo) => (
            <Botao key={estilo} estilo={estilo} tamanho={tamanho} icone={<Icone nome="check" />}>
              Concluir
            </Botao>
          ))}
        </div>
      ))}
    </div>
  ),
};

/** Desabilitado (45%, sem sombra, com o motivo por perto) e carregando (giro e verbo no gerúndio). */
export const Estados: Story = {
  render: () => (
    <div className="historia-linha">
      <div>
        <Botao disabled aria-describedby="motivo">
          Salvar
        </Botao>
        <p id="motivo" className="historia-rotulo">
          Preencha o nome da tarefa.
        </p>
      </div>
      <Botao carregando>Salvando…</Botao>
    </div>
  ),
};

export const SemIcone: Story = { args: { icone: undefined, children: "Começar" } };
