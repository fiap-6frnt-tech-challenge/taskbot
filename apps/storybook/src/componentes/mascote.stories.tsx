import type { Meta, StoryObj } from "@storybook/react-vite";
import { CORES_DO_ROBO, Mascote, type CorDoRobo, type ExpressaoMascote } from "@taskbot/ui";
import "./componentes.css";

const expressoes: ExpressaoMascote[] = ["feliz", "incentivo", "foco", "pediuAjuda", "esperando", "comemora", "felizComCheck", "comemoraComFaiscas"];
const cores = Object.keys(CORES_DO_ROBO) as CorDoRobo[];

const meta = {
  title: "Componentes/Mascote",
  component: Mascote,
  tags: ["autodocs"],
  args: { expressao: "feliz", tamanho: 120, cor: "lavanda", nome: "Faísca" },
  argTypes: { expressao: { control: "select", options: expressoes }, cor: { control: "select", options: cores } },
} satisfies Meta<typeof Mascote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** O responsável escolhe a cor e o nome no cadastro da criança. */
export const Cores: Story = {
  render: (args) => (
    <div className="historia-linha">
      {cores.map((cor) => (
        <Mascote key={cor} {...args} cor={cor} />
      ))}
    </div>
  ),
};

export const Expressoes: Story = {
  render: (args) => (
    <div className="historia-linha">
      {expressoes.map((expressao) => (
        <Mascote key={expressao} {...args} expressao={expressao} />
      ))}
    </div>
  ),
};

/** Figma, Movimento e som: sobe e desce 7 px em 3,2 s só no Ateliê; parado no baixo estímulo e com movimento reduzido. */
export const Flutuando: Story = { args: { flutuar: true }, globals: { modo: "atelie" } };
