import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import * as Web from "@taskbot/ui";
import * as Nativo from "@taskbot/ui-native";
import { useState, type ReactNode } from "react";
import { Coluna, comPreferencias, Linha } from "../nativos/nativo";
import "./componentes.css";

function LadoALado({ web, nativo }: { web: ReactNode; nativo: ReactNode }) {
  return (
    <div className="historia-plataformas">
      <div>
        <p className="historia-plataforma">
          Web · <code>@taskbot/ui</code>
        </p>
        {web}
      </div>
      <div>
        <p className="historia-plataforma">
          Nativo · <code>@taskbot/ui-native</code>
        </p>
        {nativo}
      </div>
    </div>
  );
}

const meta = {
  title: "Componentes/Web × Nativo",
  id: "componentes-web-e-nativo",
  tags: ["autodocs"],
  decorators: [comPreferencias],
  parameters: {
    docs: {
      description: {
        component:
          "O mesmo componente nas duas plataformas, com as mesmas props e os mesmos tokens. À esquerda, o `@taskbot/ui` da web (React e CSS Modules); à direita, o `@taskbot/ui-native` do app, renderizado aqui com react-native-web. Troque o modo, o tema, o contraste, a fonte e o tamanho na barra: os dois lados mudam juntos.",
      },
    },
  },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

const estilos = ["primario", "suave", "fantasma", "neutro"] as const;

/** Os quatro estilos, desabilitado, carregando e o Mini (38 px, com área de toque de 48 px). */
export const Botao: Story = {
  name: "Botão",
  render: () => (
    <LadoALado
      web={
        <div className="historia-coluna">
          <div className="historia-linha">
            {estilos.map((estilo) => (
              <Web.Botao key={estilo} estilo={estilo} icone={<Web.Icone nome="check" />}>
                Concluir
              </Web.Botao>
            ))}
          </div>
          <div className="historia-linha">
            <Web.Botao disabled>Salvar</Web.Botao>
            <Web.Botao carregando>Salvando…</Web.Botao>
            <Web.Botao tamanho="mini">Mini</Web.Botao>
          </div>
        </div>
      }
      nativo={
        <Coluna>
          <Linha>
            {estilos.map((estilo) => (
              <Nativo.Botao key={estilo} estilo={estilo} icone={<Nativo.Icone nome="check" />}>
                Concluir
              </Nativo.Botao>
            ))}
          </Linha>
          <Linha>
            <Nativo.Botao disabled>Salvar</Nativo.Botao>
            <Nativo.Botao carregando>Salvando…</Nativo.Botao>
            <Nativo.Botao tamanho="mini">Mini</Nativo.Botao>
          </Linha>
        </Coluna>
      }
    />
  ),
};

/** Status, peças, habilidade, carimbo e etapas: símbolo e texto, nunca só cor. */
export const SelosEEtiquetas: Story = {
  name: "Selos e etiquetas",
  globals: { modo: "atelie" },
  render: () => (
    <LadoALado
      web={
        <div className="historia-coluna">
          <div className="historia-linha">
            <Web.SeloStatus status="feita" />
            <Web.SeloStatus status="aguardando" />
            <Web.SeloStatus status="pausada_ajuda" />
            <Web.SeloPeca quantidade={3} />
          </div>
          <div className="historia-linha">
            <Web.EtiquetaHabilidade habilidade="autocuidado" />
            <Web.Carimbo tipo="aprovado" />
          </div>
          <Web.BarraDeEtapas feitas={3} total={5} />
        </div>
      }
      nativo={
        <Coluna>
          <Linha>
            <Nativo.SeloStatus status="feita" />
            <Nativo.SeloStatus status="aguardando" />
            <Nativo.SeloStatus status="pausada_ajuda" />
            <Nativo.SeloPeca quantidade={3} />
          </Linha>
          <Linha>
            <Nativo.EtiquetaHabilidade habilidade="autocuidado" />
            <Nativo.Carimbo tipo="aprovado" />
          </Linha>
          <Nativo.BarraDeEtapas feitas={3} total={5} />
        </Coluna>
      }
    />
  ),
};

const tarefa = {
  titulo: "Escovar os dentes",
  icone: "escovaDeDentes",
  habilidade: "autocuidado",
  total: 5,
  feitas: 2,
  estado: "em_andamento",
  passo: "Coloque a pasta na escova",
  duracao: "3 min",
  pecas: 2,
} as const;

/** Em andamento no Ateliê: o mascote flutua para fora do cartão nas duas plataformas. */
export const CartaoDeTarefa: Story = {
  name: "Cartão de tarefa",
  globals: { modo: "atelie" },
  render: () => (
    <LadoALado
      web={
        <div className="historia-com-mascote">
          <Web.CartaoDeTarefa {...tarefa} />
        </div>
      }
      nativo={
        <div className="historia-com-mascote">
          <Nativo.CartaoDeTarefa {...tarefa} />
        </div>
      }
    />
  ),
};

const temas = [
  { valor: "sistema", rotulo: "Sistema" },
  { valor: "claro", rotulo: "Claro" },
  { valor: "escuro", rotulo: "Escuro" },
] as const;

type Tema = (typeof temas)[number]["valor"];

function FormularioWeb() {
  const [tema, setTema] = useState<Tema>("sistema");
  return (
    <div className="historia-coluna">
      <Web.CampoTexto rotulo="E-mail" dica="Usamos só para entrar e para avisos." />
      <Web.CampoTexto rotulo="E-mail" erro="Confira o e-mail: falta o @." defaultValue="ana.exemplo.com" />
      <Web.AlternadorSegmentado legenda="Tema" opcoes={temas} valor={tema} onMudar={setTema} />
    </div>
  );
}

function FormularioNativo() {
  const [tema, setTema] = useState<Tema>("sistema");
  return (
    <Coluna>
      <Nativo.CampoTexto rotulo="E-mail" dica="Usamos só para entrar e para avisos." />
      <Nativo.CampoTexto rotulo="E-mail" erro="Confira o e-mail: falta o @." defaultValue="ana.exemplo.com" />
      <Nativo.AlternadorSegmentado legenda="Tema" opcoes={temas} valor={tema} onMudar={setTema} />
    </Coluna>
  );
}

/** Campo com dica e com erro, e o alternador segmentado (grupo de rádio). */
export const Formularios: Story = {
  name: "Formulários",
  render: () => <LadoALado web={<FormularioWeb />} nativo={<FormularioNativo />} />,
};

/** Aviso de sucesso e de erro, e o estado de erro ao carregar uma tela. */
export const Feedback: Story = {
  render: () => (
    <LadoALado
      web={
        <div className="historia-coluna">
          <Web.Aviso tipo="sucesso" onFechar={() => {}}>
            Tarefa criada para Lia.
          </Web.Aviso>
          <Web.Aviso tipo="erro" onFechar={() => {}}>
            Não deu para salvar. Confira a conexão e tente de novo.
          </Web.Aviso>
          <Web.EstadoDaTela tipo="erro" onTentarDeNovo={() => {}} />
        </div>
      }
      nativo={
        <Coluna>
          <Nativo.Aviso tipo="sucesso" onFechar={() => {}}>
            Tarefa criada para Lia.
          </Nativo.Aviso>
          <Nativo.Aviso tipo="erro" onFechar={() => {}}>
            Não deu para salvar. Confira a conexão e tente de novo.
          </Nativo.Aviso>
          <Nativo.EstadoDaTela tipo="erro" onTentarDeNovo={() => {}} />
        </Coluna>
      }
    />
  ),
};

/** Linha de tarefa, estatística e contador de peças. */
export const LinhasEIndicadores: Story = {
  name: "Linhas e indicadores",
  render: () => (
    <LadoALado
      web={
        <div className="historia-coluna">
          <Web.LinhaDeTarefa
            titulo="Arrumar a mochila"
            icone="calendario"
            detalhe="07:25 · Manhã"
            status="aguardando"
            acoes={<Web.Botao tamanho="mini">Confirmar</Web.Botao>}
          />
          <div className="historia-linha">
            <Web.CartaoDeEstatistica valor="3" rotulo="Para confirmar" tom="aguardando" />
            <Web.ContadorDePecas quantidade={12} />
          </div>
        </div>
      }
      nativo={
        <Coluna>
          <Nativo.LinhaDeTarefa
            titulo="Arrumar a mochila"
            icone="calendario"
            detalhe="07:25 · Manhã"
            status="aguardando"
            acoes={<Nativo.Botao tamanho="mini">Confirmar</Nativo.Botao>}
          />
          <Linha>
            <Nativo.CartaoDeEstatistica valor="3" rotulo="Para confirmar" tom="aguardando" />
            <Nativo.ContadorDePecas quantidade={12} />
          </Linha>
        </Coluna>
      }
    />
  ),
};

/** Robô montado, patente e peça rara da Oficina. */
export const Conquistas: Story = {
  globals: { modo: "atelie" },
  render: () => (
    <LadoALado
      web={
        <div className="historia-linha">
          <Web.RoboMontado estagio={3} raras={["antena_dourada"]} tamanho={120} descricao="Faísca, estágio Funcionando, com antena dourada" />
          <Web.Patente estado="ganha" habilidade="organizacao" nivel={2} numero={1} assinatura="Patente de Lia · 12/11" />
          <Web.PecaRara peca="antena_dourada" ganha />
        </div>
      }
      nativo={
        <Linha>
          <Nativo.RoboMontado estagio={3} raras={["antena_dourada"]} tamanho={120} descricao="Faísca, estágio Funcionando, com antena dourada" />
          <Nativo.Patente estado="ganha" habilidade="organizacao" nivel={2} numero={1} assinatura="Patente de Lia · 12/11" />
          <Nativo.PecaRara peca="antena_dourada" ganha />
        </Linha>
      }
    />
  ),
};

/** Esqueleto com a forma do cartão e o indicador que aparece depois de 1 s. */
export const Carregando: Story = {
  render: () => (
    <LadoALado
      web={
        <div className="historia-coluna">
          <Web.Indicador />
          <Web.Esqueleto variante="cartao" />
        </div>
      }
      nativo={
        <Coluna>
          <Nativo.Indicador />
          <Nativo.Esqueleto variante="cartao" />
        </Coluna>
      }
    />
  ),
};
