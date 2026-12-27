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

/** Tamanho (linhas) × estilo (colunas: Primário, Suave, Fantasma e Neutro), como no Figma. */
const grade = () => (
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
);

/** Baloo 2, raio de 16 px (22 px no Grande) e degrau no Primário. */
export const Atelie: Story = { render: grade, globals: { modo: "atelie" } };

/** Outfit, raio de 8 px, sem degrau. */
export const Laboratorio: Story = { render: grade, globals: { modo: "laboratorio" } };

/** Inter, raio de 14 px, sem degrau. */
export const Pais: Story = { render: grade, globals: { modo: "pais" } };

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

/** Anel de foco de 3 px, afastado 3 px, só pelo teclado: no clique do mouse ele não aparece. */
export const Foco: Story = { play: async ({ userEvent }) => { await userEvent.tab(); } };
