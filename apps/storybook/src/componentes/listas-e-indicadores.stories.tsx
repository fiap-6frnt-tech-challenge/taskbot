import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Botao,
  BotaoDeAjuda,
  CartaoDeEstatistica,
  ContadorDePecas,
  ItemDaLinhaDoTempo,
  LinhaDeAprovacao,
  LinhaDeMissao,
  LinhaDeTarefa,
  type Autonomia,
  type LinhaDeAprovacaoProps,
} from "@taskbot/ui";
import { useState } from "react";
import "./componentes.css";

const meta = {
  title: "Componentes/Listas e indicadores",
  component: ItemDaLinhaDoTempo,
  tags: ["autodocs"],
  args: { titulo: "Escovar os dentes", icone: "escovaDeDentes", habilidade: "autocuidado", detalhe: "07:10 · 3 min · 2 peças", status: "a_fazer" },
  argTypes: { status: { control: "select", options: ["a_fazer", "feita", "aguardando"] } },
} satisfies Meta<typeof ItemDaLinhaDoTempo>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = { globals: { modo: "atelie" } };

/** Item da linha do tempo (Meu dia do Ateliê): A fazer, Feito (com carimbo Concluído) e Aguardando. */
export const LinhaDoTempo: Story = {
  globals: { modo: "atelie" },
  render: (args) => (
    <div className="historia-coluna historia-media historia-painel">
      <ItemDaLinhaDoTempo {...args} status="a_fazer" />
      <ItemDaLinhaDoTempo {...args} status="feita" />
      <ItemDaLinhaDoTempo {...args} status="aguardando" />
    </div>
  ),
};

/** Linha de missão (Laboratório): Iniciar, Concluída e Enviada. */
export const Missoes: Story = {
  globals: { modo: "laboratorio" },
  render: () => (
    <div className="historia-coluna historia-larga historia-painel">
      <LinhaDeMissao
        horario="19:00"
        titulo="Entregar trabalho de História"
        icone="livro"
        habilidade="estudos"
        detalhe="Até 23:59 · portal da escola · 30 min · 6 peças"
        nivel={{ texto: "Estudos Nv 2 → 3", progresso: 0.6 }}
        acao="iniciar"
        onIniciar={() => {}}
      />
      <LinhaDeMissao
        horario="06:50"
        titulo="Escovar os dentes"
        icone="escovaDeDentes"
        habilidade="autocuidado"
        detalhe="Concluída · +2 peças"
        nivel={{ texto: "Autocuidado Nv 3 → 4", progresso: 0.9 }}
        acao="concluida"
      />
      <LinhaDeMissao
        horario="13:30"
        titulo="Lavar a louça do almoço"
        icone="louca"
        habilidade="casa"
        detalhe="15 min · 4 peças"
        nivel={{ texto: "Ajudar em casa Nv 2 → 3", progresso: 0.1 }}
        acao="enviada"
      />
    </div>
  ),
};

/** Linha de tarefa (pais): Confirmar, Adiar e Feito. As ações são botões Mini de quem usa. */
export const LinhasDosPais: Story = {
  globals: { modo: "pais" },
  render: () => (
    <div className="historia-media historia-painel">
      <LinhaDeTarefa
        titulo="Arrumar a mochila"
        icone="calendario"
        detalhe="07:25 · Manhã · Responsável confirma"
        status="aguardando"
        acoes={<Botao tamanho="mini">Confirmar</Botao>}
      />
      <LinhaDeTarefa
        titulo="Lição de matemática"
        icone="livro"
        detalhe="15:00 · Tarde · Responsável confirma"
        status="a_fazer"
        acoes={
          <>
            <Botao estilo="fantasma" tamanho="mini">
              Adiar
            </Botao>
            <Botao estilo="fantasma" tamanho="mini">
              Hoje não
            </Botao>
          </>
        }
      />
      <LinhaDeTarefa titulo="Escovar os dentes" icone="escovaDeDentes" detalhe="07:10 · Manhã · Automática" status="feita" />
    </div>
  ),
};

function Aprovacao(props: Partial<LinhaDeAprovacaoProps>) {
  const [autonomia, setAutonomia] = useState<Autonomia>(props.pediuAjuda ? "com_ajuda" : "sozinho");
  const [selecionada, setSelecionada] = useState(false);
  return (
    <LinhaDeAprovacao
      titulo="Arrumar a mochila · Lia"
      icone="calendario"
      detalhe="Enviada às 07:31 · 3 peças · Organização"
      autonomia={autonomia}
      onAutonomia={setAutonomia}
      selecionada={selecionada}
      onSelecionar={setSelecionada}
      onRevisar={() => {}}
      onAprovar={() => {}}
      {...props}
    />
  );
}

/**
 * Linha de aprovação: a caixa marca para aprovar em lote; a autonomia vai junto com o Aprovar.
 * Comum, com pedido de ajuda, de um dia que passou (sem Revisar juntos) e enquanto aprova.
 */
export const LinhaDeAprovacaoDosPais: Story = {
  name: "Linha de aprovação",
  globals: { modo: "pais" },
  render: () => (
    <div className="historia-larga historia-painel">
      <Aprovacao />
      <Aprovacao titulo="Lição de matemática · Lia" icone="livro" detalhe="Enviada às 15:40 · 3 peças · Estudos" pediuAjuda />
      <Aprovacao titulo="Lavar a louça do almoço · Theo" icone="louca" detalhe="Enviada ontem às 20:10 · 4 peças · Ajudar em casa" onRevisar={undefined} />
      <Aprovacao titulo="Arrumar a cama · Theo" detalhe="Enviada às 08:02 · 2 peças · Organização" acao="aprovando" />
    </div>
  ),
};

/** Cartão de estatística: vidro no Laboratório; na área dos pais, o valor pode levar a cor de status. */
export const Estatisticas: Story = {
  // Fora do Ateliê, para o data-modo de cada quadro valer (o Ateliê de fora venceria)
  globals: { modo: "pais" },
  render: () => (
    <div className="historia-linha">
      <div data-modo="laboratorio" className="historia-painel">
        <CartaoDeEstatistica valor="1/7" rotulo="missões concluídas" />
      </div>
      <CartaoDeEstatistica valor="1" rotulo="Feitas hoje" />
      <CartaoDeEstatistica valor="3" rotulo="Para confirmar" tom="aguardando" />
      <CartaoDeEstatistica valor="1" rotulo="Pediu ajuda" tom="ajuda" />
    </div>
  ),
};

/** Contador de peças. Peças nunca são tiradas como castigo. */
export const Pecas: Story = {
  // Fora do Ateliê, para o data-modo de cada quadro valer (o Ateliê de fora venceria)
  globals: { modo: "pais" },
  render: () => (
    <div className="historia-linha">
      <div data-modo="atelie">
        <ContadorDePecas quantidade={12} />
      </div>
      <div data-modo="laboratorio">
        <ContadorDePecas quantidade={1} />
      </div>
    </div>
  ),
};

/** Botão de ajuda: fixo no canto inferior direito da tela (aqui, do quadro tracejado). */
export const Ajuda: Story = {
  // Fora do Ateliê, para o data-modo de cada quadro valer (o Ateliê de fora venceria)
  globals: { modo: "pais" },
  render: () => (
    <div className="historia-linha">
      <div data-modo="atelie" className="historia-tela">
        <BotaoDeAjuda onPedirAjuda={() => {}} />
      </div>
      <div data-modo="laboratorio" className="historia-tela">
        <BotaoDeAjuda onPedirAjuda={() => {}} />
      </div>
    </div>
  ),
};
