import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  BarraDeAbas,
  BarraLateral,
  BarraLateralCompacta,
  Botao,
  CabecalhoMobile,
  ItemDeMenu,
  Logo,
  type ItemDeNavegacao,
  type Perfil,
} from "@taskbot/ui";
import "./componentes.css";

/** Os destinos da área dos pais, na ordem do Mapa de navegação. */
const itens: ItemDeNavegacao[] = [
  { href: "#painel", rotulo: "Painel da semana", rotuloCurto: "Painel", icone: "grafico" },
  { href: "#fila", rotulo: "Fila de confirmação", rotuloCurto: "Fila", icone: "check", contador: 3 },
  { href: "#trocas", rotulo: "Trocas e extrato", rotuloCurto: "Trocas", icone: "presente", contador: 1 },
  { href: "#tarefas", rotulo: "Tarefas", icone: "ferramentas" },
  { href: "#recompensas", rotulo: "Recompensas", rotuloCurto: "Prêmios", icone: "ingresso" },
  { href: "#agenda", rotulo: "Agenda escolar", rotuloCurto: "Agenda", icone: "escola" },
  { href: "#familia", rotulo: "Família", icone: "familia" },
  { href: "#alertas", rotulo: "Alertas", icone: "sino", contador: 2 },
  { href: "#preferencias", rotulo: "Preferências", rotuloCurto: "Ajustes", icone: "acessibilidade" },
];

const abas = ["#painel", "#fila", "#tarefas", "#familia"];

const perfil: Perfil = {
  nome: "Ana",
  detalhe: "Família Souza",
  acoes: (
    <Botao estilo="fantasma" tamanho="mini">
      Sair
    </Botao>
  ),
};

const meta = {
  title: "Componentes/Navegação",
  component: ItemDeMenu,
  tags: ["autodocs"],
  args: { item: itens[1]!, ativo: false, compacto: false },
  globals: { modo: "pais" },
  decorators: [(Story) => <div style={{ maxWidth: 260 }}><Story /></div>],
} satisfies Meta<typeof ItemDeMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Item de menu: padrão, ativo (aria-current="page") e com contador. Alvo mínimo de 48 px. */
export const ItemPadrao: Story = { args: { item: itens[3]! } };

export const ItemAtivo: Story = { args: { item: itens[0]!, ativo: true } };

export const ItemComContador: Story = {};

export const ItemComFoco: Story = { args: { item: itens[3]! }, play: async ({ userEvent }) => { await userEvent.tab(); } };

/** Barra lateral do desktop (≥ 1200 px): 16 rem, com o perfil no rodapé. */
export const Lateral: Story = {
  decorators: [(Story) => <div style={{ height: 760 }}><Story /></div>],
  render: () => <BarraLateral itens={itens} ativo="#painel" perfil={perfil} />,
};

/** Barra compacta do tablet (768–1199 px): 88 px, rótulo curto e alvo de 64 px. O avatar abre o perfil. */
export const Compacta: Story = {
  decorators: [(Story) => <div style={{ height: 900 }}><Story /></div>],
  render: () => <BarraLateralCompacta itens={itens} ativo="#fila" perfil={perfil} />,
};

/** Abas do celular (< 768 px): Painel, Fila, Tarefas, Família e Mais, que abre os outros destinos. */
export const Abas: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 390 }}><Story /></div>],
  render: () => (
    <BarraDeAbas
      itens={itens.filter((i) => abas.includes(i.href))}
      mais={itens.filter((i) => !abas.includes(i.href))}
      ativo="#painel"
    />
  ),
};

/** Topo da web no celular: logo, alertas com contador e perfil. */
export const Cabecalho: Story = {
  decorators: [(Story) => <div style={{ maxWidth: 390 }}><Story /></div>],
  render: () => <CabecalhoMobile alertas={itens[7]} perfil={perfil} />,
};

/** Logo horizontal e só o símbolo. A palavra "TaskBot" segue a cor do texto (tema escuro). */
export const Logos: Story = {
  render: () => (
    <div className="historia-linha">
      <Logo altura={67} />
      <Logo variante="simbolo" altura={67} />
    </div>
  ),
};
