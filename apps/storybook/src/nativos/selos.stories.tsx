import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { BarraDeEtapas, Carimbo, EtiquetaHabilidade, Selo, SeloPeca, SeloStatus, type StatusTarefa } from "@taskbot/ui-native";
import { Coluna, comPreferencias, Linha } from "./nativo";

const status: StatusTarefa[] = ["feita", "aguardando", "a_fazer", "em_andamento", "pausada", "pausada_ajuda", "em_revisao", "adiada", "cancelada", "nao_realizada"];

/** Selo de status, etiqueta de habilidade, carimbo e barra de etapas de @taskbot/ui-native. */
const meta = {
  title: "Nativos/Selos, etiquetas e etapas",
  component: SeloStatus,
  tags: ["autodocs"],
  decorators: [comPreferencias],
  args: { status: "feita" },
  argTypes: { status: { control: "select", options: status } },
} satisfies Meta<typeof SeloStatus>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {};

const selos = () => (
  <Linha>
    {status.map((s) => (
      <SeloStatus key={s} status={s} />
    ))}
    <SeloPeca quantidade={1} />
    <SeloPeca quantidade={3} />
    <Selo tom="peca">20 peças</Selo>
    <Selo tom="marca">vira selo de família</Selo>
    <Selo tom="feito" simbolo="✓">Aprovada · combinar dia</Selo>
    <Selo tom="peca" simbolo="★">Realizada</Selo>
  </Linha>
);

/** Símbolo e texto, nunca só cor. O TalkBack lê só o texto. Corpo 800 e pílula no Ateliê. */
export const SelosAtelie: Story = { render: selos, globals: { modo: "atelie" } };

/** Corpo 600 e raio de 8 px no Laboratório. */
export const SelosLaboratorio: Story = { render: selos, globals: { modo: "laboratorio" } };

const etiquetas = () => (
  <Linha>
    <EtiquetaHabilidade habilidade="estudos" />
    <EtiquetaHabilidade habilidade="organizacao" />
    <EtiquetaHabilidade habilidade="autocuidado" />
    <EtiquetaHabilidade habilidade="casa" />
  </Linha>
);

/** Ícone Duotone e nome da habilidade, no fundo suave da habilidade. */
export const EtiquetasAtelie: Story = { render: etiquetas, globals: { modo: "atelie" } };

export const EtiquetasLaboratorio: Story = { render: etiquetas, globals: { modo: "laboratorio" } };

const carimbos = () => (
  <Linha>
    <Carimbo tipo="aprovado" />
    <Carimbo tipo="concluido" />
    <Carimbo tipo="enviado" />
    <Carimbo tipo="desbloqueado" />
  </Linha>
);

/** Cai e assenta ao aparecer (380 ms no Ateliê); parado no baixo estímulo. */
export const CarimbosAtelie: Story = { render: carimbos, globals: { modo: "atelie" } };

export const CarimbosLaboratorio: Story = { render: carimbos, globals: { modo: "laboratorio" } };

const etapas = () => (
  <Coluna>
    {[0, 1, 2, 3, 4, 5].map((feitas) => (
      <BarraDeEtapas key={feitas} feitas={feitas} total={5} />
    ))}
  </Coluna>
);

/** 0 a 5 de 5. O TalkBack lê "Passo 3 de 5" como barra de progresso. */
export const EtapasAtelie: Story = { render: etapas, globals: { modo: "atelie" } };

export const EtapasLaboratorio: Story = { render: etapas, globals: { modo: "laboratorio" } };
