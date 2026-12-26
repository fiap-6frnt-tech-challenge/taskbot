import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { AlternadorSegmentado, AUTONOMIAS, CampoDePin, CampoTexto, Cartao, TecladoNumerico, Texto, type EstadoPin } from "@taskbot/ui-native";
import { useState } from "react";
import { View } from "react-native";
import { Coluna, comPreferencias, Linha } from "./nativo";

/** Campo de PIN com teclado, alternador segmentado e cartão de @taskbot/ui-native. */
const meta = {
  title: "Nativos/Formulários",
  component: CampoDePin,
  tags: ["autodocs"],
  decorators: [comPreferencias],
  args: { valor: "", estado: "digitando" },
  argTypes: { estado: { control: "inline-radio", options: ["digitando", "erro", "confirmado"] } },
} satisfies Meta<typeof CampoDePin>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Vazio, digitando, erro (sem vermelho: o robô ajuda) e confirmado, como no Figma. */
export const EstadosDoPin: Story = {
  globals: { modo: "atelie" },
  render: () => (
    <Linha>
      <CampoDePin valor="" />
      <CampoDePin valor="12" />
      <CampoDePin valor="1234" estado="erro" />
      <CampoDePin valor="1234" estado="confirmado" mensagem="Oi, Lia! Abrindo o seu Ateliê…" />
    </Linha>
  ),
};

const PIN_DA_DEMONSTRACAO = "1234";

function EntradaComTeclado() {
  const [valor, setValor] = useState("");
  const [estado, setEstado] = useState<EstadoPin>("digitando");
  const digitar = (digito: string) => {
    const novo = (estado === "erro" ? "" : valor) + digito;
    setEstado("digitando");
    setValor(novo);
    if (novo.length === 4) setEstado(novo === PIN_DA_DEMONSTRACAO ? "confirmado" : "erro");
  };
  return (
    <View style={{ gap: 24, alignItems: "center" }}>
      <CampoDePin valor={valor} estado={estado} mensagem={estado === "confirmado" ? "Oi, Lia! Abrindo o seu Ateliê…" : undefined} />
      <TecladoNumerico
        onDigito={digitar}
        onApagar={() => {
          setEstado("digitando");
          setValor((atual) => (estado === "erro" ? "" : atual.slice(0, -1)));
        }}
        desabilitado={estado === "confirmado"}
      />
    </View>
  );
}

/** Teclas de 88 × 72 px, sem tempo limite. Experimente: o PIN da demonstração é 1234. */
export const PinComTeclado: Story = { globals: { modo: "atelie" }, render: () => <EntradaComTeclado /> };

function Alternador() {
  const [tema, setTema] = useState<"sistema" | "claro" | "escuro">("sistema");
  const [nivel, setNivel] = useState<"1" | "2" | "3" | "4">("1");
  return (
    <Coluna>
      <AlternadorSegmentado
        legenda="Tema"
        opcoes={[
          { valor: "sistema", rotulo: "Sistema" },
          { valor: "claro", rotulo: "Claro" },
          { valor: "escuro", rotulo: "Escuro" },
        ]}
        valor={tema}
        onMudar={setTema}
      />
      <AlternadorSegmentado
        legenda="Tamanho da letra"
        descricao="Soma com o tamanho escolhido no celular."
        opcoes={[
          { valor: "1", rotulo: "A" },
          { valor: "2", rotulo: "A+" },
          { valor: "3", rotulo: "A++" },
          { valor: "4", rotulo: "A+++" },
        ]}
        valor={nivel}
        onMudar={setNivel}
      />
    </Coluna>
  );
}

/** Grupo de rádio (2 a 4 opções): o TalkBack lê "opção, selecionada" em cada segmento. */
export const AlternadorDePreferencias: Story = { globals: { modo: "pais" }, render: () => <Alternador /> };

function AlternadorDaFila() {
  const [autonomia, setAutonomia] = useState<"sozinho" | "com_lembrete" | "com_ajuda">("sozinho");
  return (
    <Cartao style={{ maxWidth: 358 }}>
      <AlternadorSegmentado legenda="Como foi: Arrumar a mochila · Lia" ocultarLegenda compacto opcoes={AUTONOMIAS} valor={autonomia} onMudar={setAutonomia} />
    </Cartao>
  );
}

/** `compacto`: segmentos iguais na largura toda e rótulo de 14 px, para a autonomia na fila do app (390 px). */
export const AlternadorCompacto: Story = { globals: { modo: "pais" }, render: () => <AlternadorDaFila /> };

const cartao = () => (
  <Cartao style={{ maxWidth: 358, gap: 8 }}>
    <Texto papel="titulo2">Arrumar a mochila</Texto>
    <Texto cor="textoSuave">Tire tudo da mochila, separe o que é de hoje e guarde o estojo.</Texto>
  </Cartao>
);

/** Contêiner do Design System. Ateliê: sem borda, sombra de cartão, 28 px de respiro. */
export const CartaoAtelie: Story = { globals: { modo: "atelie" }, render: cartao };

/** Laboratório e pais: borda, sombra de vidro e 24 px de respiro. */
export const CartaoLaboratorio: Story = { globals: { modo: "laboratorio" }, render: cartao };

/** Campo de texto dos pais: vazio, com dica e com erro (a mensagem diz o erro, não só a borda). Rótulo e dica vão para o leitor de tela. */
export const CamposDeTexto: Story = {
  globals: { modo: "pais" },
  render: () => (
    <Coluna>
      <CampoTexto rotulo="E-mail" placeholder="ana@exemplo.com" />
      <CampoTexto rotulo="Senha" dica="Mínimo de 8 caracteres." secureTextEntry defaultValue="senha123" />
      <CampoTexto rotulo="E-mail" erro="Confira o e-mail: falta o @." defaultValue="ana.exemplo.com" />
    </Coluna>
  ),
};

/** Campo, alternador e teclado numérico com o anel de foco: Tab percorre os três na ordem da tela. */
export const Foco: Story = {
  globals: { modo: "pais" },
  render: () => (
    <Coluna>
      <CampoTexto rotulo="E-mail" placeholder="ana@exemplo.com" />
      <Alternador />
    </Coluna>
  ),
  play: async ({ userEvent }) => {
    await userEvent.tab();
  },
};

export const FocoNoTeclado: Story = {
  globals: { modo: "atelie" },
  render: () => <EntradaComTeclado />,
  play: async ({ userEvent }) => {
    await userEvent.tab();
  },
};
