import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import {
  Botao,
  BotaoDeAjuda,
  CartaoDeEstatistica,
  CartaoDeTarefa,
  ContadorDePecas,
  ItemDaLinhaDoTempo,
  LinhaDeAprovacao,
  LinhaDeMissao,
  LinhaDeTarefa,
  ProvedorDePreferencias,
  type Autonomia,
  type CartaoDeTarefaProps,
  type EstadoDoCartao,
  type LinhaDeAprovacaoProps,
} from "@taskbot/ui-native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Coluna, comPreferencias, Linha } from "./nativo";

const estados: EstadoDoCartao[] = ["a_fazer", "em_andamento", "pausada", "pausada_ajuda", "aguardando", "em_revisao", "feita"];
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

/** Componentes de rotina de @taskbot/ui-native, com as mesmas props da web. */
const meta = {
  title: "Nativos/Componentes de rotina",
  component: CartaoDeTarefa,
  tags: ["autodocs"],
  decorators: [comPreferencias],
  args: { ...atelie, estado: "em_andamento", feitas: 2 },
  argTypes: { estado: { control: "select", options: estados } },
} satisfies Meta<typeof CartaoDeTarefa>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Padrao: Story = {
  globals: { modo: "atelie" },
  render: (args) => (
    <View style={styles.cartoes}>
      <CartaoDeTarefa {...args} />
    </View>
  ),
};

/** Os estados do cartão; o mascote e a fala ficam fora do TalkBack (o selo diz o estado). */
export const CartoesAtelie: Story = {
  globals: { modo: "atelie" },
  render: () => (
    <View style={styles.cartoes}>
      {estados.map((estado) => (
        <CartaoDeTarefa key={estado} {...atelie} estado={estado} feitas={FEITAS[estado]} />
      ))}
    </View>
  ),
};

export const CartoesLaboratorio: Story = {
  globals: { modo: "laboratorio" },
  render: () => (
    <View style={styles.cartoes}>
      {estados.map((estado) => (
        <CartaoDeTarefa key={estado} {...laboratorio} estado={estado} feitas={FEITAS[estado]} />
      ))}
    </View>
  ),
};

/** Modo simples: título e botão maiores. */
export const CartaoGrande: Story = {
  globals: { modo: "laboratorio" },
  render: () => (
    <View style={styles.cartoes}>
      <CartaoDeTarefa {...laboratorio} estado="a_fazer" feitas={0} grande />
    </View>
  ),
};

export const LinhaDoTempo: Story = {
  globals: { modo: "atelie" },
  render: () => (
    <Coluna largura={420}>
      {(["a_fazer", "feita", "aguardando"] as const).map((status) => (
        <ItemDaLinhaDoTempo key={status} titulo="Escovar os dentes" icone="escovaDeDentes" habilidade="autocuidado" detalhe="07:10 · 3 min · 2 peças" status={status} />
      ))}
    </Coluna>
  ),
};

export const Missoes: Story = {
  globals: { modo: "laboratorio" },
  render: () => (
    <Coluna largura={900}>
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
    </Coluna>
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

/** Linha de tarefa e linha de aprovação da área dos pais. */
export const AreaDosPais: Story = {
  globals: { modo: "pais" },
  render: () => (
    <Coluna largura={720}>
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
      <Aprovacao />
      <Aprovacao titulo="Lição de matemática · Lia" icone="livro" detalhe="Enviada às 15:40 · 3 peças · Estudos" pediuAjuda />
      <Aprovacao titulo="Lavar a louça do almoço · Theo" icone="louca" detalhe="Enviada ontem às 20:10 · 4 peças · Ajudar em casa" onRevisar={undefined} />
      <Aprovacao titulo="Arrumar a cama · Theo" detalhe="Enviada às 08:02 · 2 peças · Organização" acao="aprovando" />
    </Coluna>
  ),
};

/** Estatística (vidro na criança, cartão na área dos pais), contador de peças e botão de ajuda. */
export const Indicadores: Story = {
  globals: { modo: "pais" },
  render: () => (
    <Coluna largura={640}>
      <Linha>
        <ProvedorDePreferencias valor={{ modo: "laboratorio" }}>
          <CartaoDeEstatistica valor="1/7" rotulo="missões concluídas" />
        </ProvedorDePreferencias>
        <CartaoDeEstatistica valor="1" rotulo="Feitas hoje" />
        <CartaoDeEstatistica valor="3" rotulo="Para confirmar" tom="aguardando" />
      </Linha>
      <Linha>
        <ProvedorDePreferencias valor={{ modo: "atelie" }}>
          <ContadorDePecas quantidade={12} />
        </ProvedorDePreferencias>
        <ProvedorDePreferencias valor={{ modo: "laboratorio" }}>
          <ContadorDePecas quantidade={1} />
        </ProvedorDePreferencias>
      </Linha>
      <Linha>
        <ProvedorDePreferencias valor={{ modo: "atelie" }}>
          <View style={styles.tela}>
            <BotaoDeAjuda onPedirAjuda={() => {}} />
          </View>
        </ProvedorDePreferencias>
        <ProvedorDePreferencias valor={{ modo: "laboratorio" }}>
          <View style={styles.tela}>
            <BotaoDeAjuda onPedirAjuda={() => {}} />
          </View>
        </ProvedorDePreferencias>
      </Linha>
    </Coluna>
  ),
};

const styles = StyleSheet.create({
  // Espaço para o mascote do Ateliê, que flutua para fora do cartão
  cartoes: { gap: 72, maxWidth: 560, paddingTop: 56, paddingRight: 64 },
  tela: { width: 256, height: 128, borderWidth: 2, borderStyle: "dashed", borderColor: "#E4DDFB", borderRadius: 14 },
});
