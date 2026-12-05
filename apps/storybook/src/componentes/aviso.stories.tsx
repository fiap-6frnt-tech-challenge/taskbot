import type { Meta, StoryObj } from "@storybook/react-vite";
import { Aviso, Botao, type TipoAviso } from "@taskbot/ui";
import { useState } from "react";
import "./componentes.css";

const textos: Record<TipoAviso, string> = {
  sucesso: "Tarefa criada para Lia.",
  informacao: 'Rafael aprovou "Arrumar a mochila".',
  enviado: "Enviado! Quando confirmarem, as peças chegam na sua oficina.",
  ajuda: "Avisamos seus responsáveis. Já já alguém vem.",
  erro: "Não deu para salvar. Confira a conexão e tente de novo.",
};

const acoes: Partial<Record<TipoAviso, string>> = { sucesso: "Desfazer", erro: "Tentar de novo" };

function Exemplo({ tipo }: { tipo: TipoAviso }) {
  const [visivel, setVisivel] = useState(true);
  const fechar = () => setVisivel(false);
  return visivel ? (
    <Aviso
      tipo={tipo}
      onFechar={fechar}
      acao={
        acoes[tipo] && (
          <Botao estilo="fantasma" tamanho="mini" onClick={fechar}>
            {acoes[tipo]}
          </Botao>
        )
      }
    >
      {textos[tipo]}
    </Aviso>
  ) : (
    <Botao estilo="fantasma" onClick={() => setVisivel(true)}>
      Mostrar de novo
    </Botao>
  );
}

const meta = {
  title: "Componentes/Feedback/Aviso",
  component: Exemplo,
  tags: ["autodocs"],
  args: { tipo: "sucesso" },
  argTypes: { tipo: { control: "inline-radio", options: Object.keys(textos) } },
} satisfies Meta<typeof Exemplo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Some em 5 s; pausa com o mouse ou o foco em cima. Na tela, fica dentro de `AreaDeAvisos`. */
export const Sucesso: Story = {};

export const Informacao: Story = { args: { tipo: "informacao" } };

/** Para a criança: fonte do Ateliê. */
export const Enviado: Story = { args: { tipo: "enviado" }, globals: { modo: "atelie" } };

export const Ajuda: Story = { args: { tipo: "ajuda" }, globals: { modo: "atelie" } };

/** Fica até alguém fechar. */
export const Erro: Story = { args: { tipo: "erro" } };
