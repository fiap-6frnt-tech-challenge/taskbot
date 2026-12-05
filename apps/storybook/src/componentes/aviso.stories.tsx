import type { Meta, StoryObj } from "@storybook/react-vite";
import { Aviso, Botao, type TipoAviso } from "@taskbot/ui";
import { useState } from "react";
import "./componentes.css";

const textos: Record<TipoAviso, string> = {
  sucesso: "Tarefa aprovada.",
  informacao: "A agenda da semana foi atualizada.",
  enviado: "Enviado para o responsável.",
  ajuda: "Pedido de ajuda enviado.",
  erro: "Não foi possível salvar. Tente de novo.",
};

function Exemplo({ tipo }: { tipo: TipoAviso }) {
  const [visivel, setVisivel] = useState(true);
  return visivel ? (
    <Aviso tipo={tipo} onFechar={() => setVisivel(false)}>
      {textos[tipo]}
    </Aviso>
  ) : (
    <Botao estilo="neutro" onClick={() => setVisivel(true)}>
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

/** Some em 5 s; pausa com o mouse ou o foco em cima. */
export const Sucesso: Story = {};

export const Informacao: Story = { args: { tipo: "informacao" } };

export const Enviado: Story = { args: { tipo: "enviado" } };

export const Ajuda: Story = { args: { tipo: "ajuda" } };

/** Fica até alguém fechar. */
export const Erro: Story = { args: { tipo: "erro" } };
