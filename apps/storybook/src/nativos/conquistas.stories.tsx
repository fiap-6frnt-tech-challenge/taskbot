import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { PaginaDoManual, Patente, PecaRara, RoboMontado, SeloDeFamilia, VitrineDoRobo, type PecaDaVitrine } from "@taskbot/ui-native";
import { Coluna, comPreferencias, Linha } from "./nativo";

const pecas: PecaDaVitrine[] = [
  { habilidade: "organizacao", nivel: 4 },
  { habilidade: "autocuidado", nivel: 3 },
  { habilidade: "estudos", nivel: 2 },
  { habilidade: "casa", nivel: 3 },
];

const meta = {
  title: "Nativos/Conquistas",
  component: RoboMontado,
  tags: ["autodocs"],
  decorators: [comPreferencias],
  args: { estagio: 3, raras: ["antena_dourada"], cor: "lavanda", tamanho: 150, descricao: "Faísca, estágio Funcionando, com antena dourada" },
  argTypes: { estagio: { control: "select", options: [1, 2, 3, 4] } },
} satisfies Meta<typeof RoboMontado>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

const vitrine = () => (
  <Coluna largura={640}>
    <VitrineDoRobo legenda="Faísca, robô de Lia" pecas={pecas}
      robo={<RoboMontado estagio={3} raras={["antena_dourada"]} descricao="Faísca, estágio Funcionando" />} />
  </Coluna>
);

/** Em tela estreita, as peças descem para baixo do robô. */
export const VitrineAtelie: Story = { render: vitrine, globals: { modo: "atelie" } };

export const VitrineLaboratorio: Story = { render: vitrine, globals: { modo: "laboratorio" } };

/** O TalkBack lê "Patente Nº 001: Hélice de arrumar. Patente de Lia · 12/11". */
export const Patentes: Story = {
  render: () => (
    <Linha>
      <Patente estado="ganha" habilidade="organizacao" nivel={2} numero={1} assinatura="Patente de Lia · 12/11" />
      <Patente estado="ganha" habilidade="casa" nivel={3} numero={7} assinatura="Patente de Lia · 03/12" />
      <Patente estado="bloqueada" />
    </Linha>
  ),
  globals: { modo: "atelie" },
};

export const PaginasDoManual: Story = {
  render: () => (
    <Linha>
      <PaginaDoManual habilidade="estudos" nivel={1} aberta />
      <PaginaDoManual habilidade="organizacao" nivel={2} aberta />
      <PaginaDoManual habilidade="autocuidado" nivel={3} aberta={false} />
    </Linha>
  ),
  globals: { modo: "laboratorio" },
};

const raras = () => (
  <Linha>
    <PecaRara peca="adesivo_estrela" ganha />
    <PecaRara peca="antena_dourada" ganha />
    <PecaRara peca="oculos_aurora" ganha={false} />
  </Linha>
);

export const PecasRarasAtelie: Story = { render: raras, globals: { modo: "atelie" } };

export const PecasRarasLaboratorio: Story = { render: raras, globals: { modo: "laboratorio" } };

export const SelosDeFamilia: Story = {
  render: () => (
    <Linha>
      <SeloDeFamilia titulo="Família em equipe" descricao="Todos ajudaram na mesma semana" ganho />
      <SeloDeFamilia titulo="Piquenique no parque" ganho={false} />
    </Linha>
  ),
};
