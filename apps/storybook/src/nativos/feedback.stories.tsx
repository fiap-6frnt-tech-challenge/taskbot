import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { Aviso, Botao, Dialogo, Esqueleto, EstadoDaTela, Icone, Indicador, Mascote, Texto, useTokens, type NomeIcone, type TipoAviso } from "@taskbot/ui-native";
import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import { Coluna, comPreferencias } from "./nativo";

interface ConteudoDoDialogo {
  titulo: string;
  sobrelinha?: string;
  ilustracao?: ReactNode;
  corpo: ReactNode;
  acoes?: ReactNode;
}

/** Abre o diálogo por um botão, como no app. O Voltar do Android fecha. */
function ExemploDeDialogo({ conteudo }: { conteudo: (fechar: () => void) => ConteudoDoDialogo }) {
  const [aberto, setAberto] = useState(false);
  const fechar = () => setAberto(false);
  const d = conteudo(fechar);
  return (
    <>
      <Botao onPress={() => setAberto(true)}>Abrir diálogo</Botao>
      <Dialogo aberto={aberto} onFechar={fechar} titulo={d.titulo} sobrelinha={d.sobrelinha} ilustracao={d.ilustracao} acoes={d.acoes}>
        {d.corpo}
      </Dialogo>
    </>
  );
}

function confirmacao(fechar: () => void): ConteudoDoDialogo {
  return {
    titulo: 'Excluir "Regar as plantas"?',
    corpo: "A tarefa sai da rotina de Lia daqui para frente. As peças que ela já ganhou continuam com ela.",
    acoes: (
      <>
        <Botao estilo="fantasma" onPress={fechar}>
          Cancelar
        </Botao>
        <Botao onPress={fechar}>Excluir tarefa</Botao>
      </>
    ),
  };
}

/** Diálogo, aviso, estado da tela e carregando de @taskbot/ui-native. */
const meta = {
  title: "Nativos/Feedback",
  component: ExemploDeDialogo,
  tags: ["autodocs"],
  decorators: [comPreferencias],
  args: { conteudo: confirmacao },
  argTypes: { conteudo: { control: false } },
} satisfies Meta<typeof ExemploDeDialogo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Área dos pais: alinhado à esquerda. No celular, ações empilhadas com a principal em cima. */
export const DialogoDeConfirmacao: Story = { globals: { modo: "pais" } };

const motivos: { icone: NomeIcone; texto: string }[] = [
  { icone: "duvida", texto: "Não entendi o que fazer" },
  { icone: "dificil", texto: "Está difícil" },
  { icone: "caixaDeFerramentas", texto: "Falta um material" },
  { icone: "conversa", texto: "Quero conversar" },
];

function Motivos({ onEscolher }: { onEscolher: () => void }) {
  const cores = useTokens();
  return (
    <View style={{ alignSelf: "stretch", gap: 10 }}>
      {motivos.map((m) => (
        <Pressable
          key={m.texto}
          accessibilityRole="button"
          onPress={onEscolher}
          style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 64, paddingHorizontal: 12, borderRadius: 18, backgroundColor: cores.ajudaSuave }}
        >
          <Icone nome={m.icone} tamanho={36} />
          <Texto papel="corpoForte" style={{ flexShrink: 1 }}>
            {m.texto}
          </Texto>
        </Pressable>
      ))}
    </View>
  );
}

/** Ateliê: mascote, texto centralizado e os motivos do pedido (conteúdo da tela, não do diálogo). */
export const DialogoPedirAjuda: Story = {
  globals: { modo: "atelie" },
  args: {
    conteudo: (fechar) => ({
      titulo: "Tudo bem pedir ajuda",
      ilustracao: <Mascote expressao="pediuAjuda" tamanho={110} />,
      corpo: (
        <>
          <Texto cor="textoSuave" style={{ textAlign: "center" }}>
            Vamos avisar seus responsáveis. Ninguém perde peças por pedir ajuda.
          </Texto>
          <Motivos onEscolher={fechar} />
          <Botao estilo="fantasma" onPress={fechar}>
            Voltar
          </Botao>
        </>
      ),
    }),
  },
};

export const DialogoDeCelebracao: Story = {
  globals: { modo: "atelie" },
  args: {
    conteudo: (fechar) => ({
      titulo: "Hélice agora está Montada",
      sobrelinha: "Nova patente!",
      ilustracao: <Mascote expressao="comemoraComFaiscas" tamanho={130} />,
      corpo: "Faísca já consegue voar baixinho. A patente foi guardada na sua pasta de inventora.",
      acoes: (
        <>
          <Botao onPress={fechar}>Ver na oficina</Botao>
          <Botao estilo="fantasma" onPress={fechar}>
            Fechar
          </Botao>
        </>
      ),
    }),
  },
};

/** Laboratório: alinhado à esquerda. */
export const DialogoManualDesbloqueado: Story = {
  globals: { modo: "laboratorio" },
  args: {
    conteudo: (fechar) => ({
      titulo: "Organização: Estável",
      sobrelinha: "Manual desbloqueado",
      ilustracao: <Mascote expressao="felizComCheck" tamanho={96} />,
      corpo: "Nova página no manual técnico do T-14: planeja a semana sem lembrete.",
      acoes: (
        <>
          <Botao onPress={fechar}>Abrir habilidades</Botao>
          <Botao estilo="fantasma" onPress={fechar}>
            Fechar
          </Botao>
        </>
      ),
    }),
  },
};

const textosDeAviso: Record<TipoAviso, string> = {
  sucesso: "Tarefa criada para Lia.",
  informacao: 'Rafael aprovou "Arrumar a mochila".',
  enviado: "Enviado! Quando confirmarem, as peças chegam na sua oficina.",
  ajuda: "Avisamos seus responsáveis. Já já alguém vem.",
  erro: "Não deu para salvar. Confira a conexão e tente de novo.",
};

function ExemploDeAviso({ tipo }: { tipo: TipoAviso }) {
  const [visivel, setVisivel] = useState(true);
  const fechar = () => setVisivel(false);
  const acao = tipo === "sucesso" ? "Desfazer" : tipo === "erro" ? "Tentar de novo" : undefined;
  return visivel ? (
    <Aviso
      tipo={tipo}
      onFechar={fechar}
      acao={
        acao && (
          <Botao estilo="fantasma" tamanho="mini" onPress={fechar}>
            {acao}
          </Botao>
        )
      }
    >
      {textosDeAviso[tipo]}
    </Aviso>
  ) : (
    <Botao estilo="fantasma" onPress={() => setVisivel(true)}>
      Mostrar de novo
    </Botao>
  );
}

/**
 * Aviso (toast): some em 5 s e pausa com o dedo em cima. Com o leitor de tela ligado, e no erro,
 * só sai quando alguém fecha. No app, fica acima das abas (`AreaDeAvisos`).
 */
export const Avisos: Story = {
  globals: { modo: "pais" },
  render: () => (
    <Coluna largura={420}>
      <ExemploDeAviso tipo="sucesso" />
      <ExemploDeAviso tipo="informacao" />
      <ExemploDeAviso tipo="erro" />
    </Coluna>
  ),
};

/** Para a criança: fonte do Ateliê. */
export const AvisosDaCrianca: Story = {
  globals: { modo: "atelie" },
  render: () => (
    <Coluna largura={420}>
      <ExemploDeAviso tipo="enviado" />
      <ExemploDeAviso tipo="ajuda" />
    </Coluna>
  ),
};

/** Vazio no Ateliê (mascote), vazio e erro ao carregar nos pais (ícone em círculo). */
export const EstadosDaTela: Story = {
  render: () => (
    <Coluna largura={400}>
      <EstadoDaTela
        tipo="vazio"
        titulo="Tudo confirmado"
        texto="Quando as crianças enviarem tarefas, elas aparecem aqui."
      />
      <EstadoDaTela
        tipo="sem_itens"
        titulo="Nenhuma tarefa ainda"
        texto="Comece pela rotina da manhã: escovar os dentes e arrumar a mochila."
        acao={<Botao>Criar primeira tarefa</Botao>}
      />
      <EstadoDaTela tipo="erro" onTentarDeNovo={() => {}} />
    </Coluna>
  ),
  globals: { modo: "pais" },
};

export const EstadosDaTelaDaCrianca: Story = {
  globals: { modo: "atelie" },
  render: () => (
    <Coluna largura={400}>
      <EstadoDaTela
        tipo="vazio"
        titulo="Tudo feito por hoje!"
        texto="Faísca agradece. Amanhã tem mais peças para montar."
        ilustracao={<Mascote expressao="comemora" tamanho={120} />}
        acao={<Botao>Ver minha oficina</Botao>}
      />
      <EstadoDaTela tipo="sem_conexao" ilustracao={<Mascote expressao="esperando" tamanho={120} />} acao={<Botao>Continuar</Botao>} />
    </Coluna>
  ),
};

/** Esqueleto com a forma do conteúdo e brilho lento; passou de 1 s, aparece o indicador. */
export const Carregando: Story = {
  globals: { modo: "atelie" },
  render: () => (
    <Coluna largura={420}>
      <Indicador />
      <Esqueleto variante="cartao" />
      <Esqueleto variante="lista" />
    </Coluna>
  ),
};
