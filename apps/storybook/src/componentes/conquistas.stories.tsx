import type { Meta, StoryObj } from "@storybook/react-vite";
import { PaginaDoManual, Patente, PecaRara, RoboMontado, SeloDeFamilia, VitrineDoRobo, type PecaDaVitrine } from "@taskbot/ui";
import "./componentes.css";

const pecas: PecaDaVitrine[] = [
  { habilidade: "organizacao", nivel: 4 },
  { habilidade: "autocuidado", nivel: 3 },
  { habilidade: "estudos", nivel: 2 },
  { habilidade: "casa", nivel: 3 },
];

const meta = {
  title: "Componentes/Conquistas",
  component: RoboMontado,
  tags: ["autodocs"],
  args: { estagio: 3, raras: ["antena_dourada"], cor: "lavanda", tamanho: 150, descricao: "Faísca, estágio Funcionando, com antena dourada" },
  argTypes: { estagio: { control: "select", options: [1, 2, 3, 4] } },
} satisfies Meta<typeof RoboMontado>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

/** O estágio geral (média dos 4 níveis) escolhe o desenho; as peças raras aparecem em qualquer estágio. */
export const Estagios: Story = {
  render: (args) => (
    <div className="historia-linha">
      {([1, 2, 3, 4] as const).map((estagio) => (
        <RoboMontado key={estagio} {...args} estagio={estagio} raras={[]} descricao={`Estágio ${estagio}`} />
      ))}
      <RoboMontado {...args} estagio={4} raras={["antena_dourada", "oculos_aurora", "adesivo_estrela"]} descricao="Turbo com as 3 raras" />
    </div>
  ),
};

const vitrine = () => (
  <div className="historia-media">
    <VitrineDoRobo legenda="Faísca, robô de Lia" pecas={pecas}
      robo={<RoboMontado estagio={3} raras={["antena_dourada"]} descricao="Faísca, estágio Funcionando" />} />
  </div>
);

export const VitrineAtelie: Story = { render: vitrine, globals: { modo: "atelie" } };

export const VitrineLaboratorio: Story = { render: vitrine, globals: { modo: "laboratorio" } };

/** Numeradas na ordem em que foram ganhas. A bloqueada não revela qual é. */
export const Patentes: Story = {
  render: () => (
    <div className="historia-linha">
      <Patente estado="ganha" habilidade="organizacao" nivel={2} numero={1} assinatura="Patente de Lia · 12/11" />
      <Patente estado="ganha" habilidade="casa" nivel={3} numero={7} assinatura="Patente de Lia · 03/12" />
      <Patente estado="bloqueada" />
    </div>
  ),
  globals: { modo: "atelie" },
};

/** A Nv 1 de cada habilidade já vem aberta. */
export const PaginasDoManual: Story = {
  render: () => (
    <div className="historia-linha">
      <PaginaDoManual habilidade="estudos" nivel={1} aberta />
      <PaginaDoManual habilidade="organizacao" nivel={2} aberta />
      <PaginaDoManual habilidade="autocuidado" nivel={3} aberta={false} />
    </div>
  ),
  globals: { modo: "laboratorio" },
};

const raras = () => (
  <div className="historia-linha">
    <PecaRara peca="adesivo_estrela" ganha />
    <PecaRara peca="antena_dourada" ganha />
    <PecaRara peca="oculos_aurora" ganha={false} />
  </div>
);

export const PecasRarasAtelie: Story = { render: raras, globals: { modo: "atelie" } };

export const PecasRarasLaboratorio: Story = { render: raras, globals: { modo: "laboratorio" } };

export const SelosDeFamilia: Story = {
  render: () => (
    <div className="historia-linha">
      <SeloDeFamilia titulo="Família em equipe" descricao="Todos ajudaram na mesma semana" ganho />
      <SeloDeFamilia titulo="Piquenique no parque" ganho={false} />
    </div>
  ),
};
