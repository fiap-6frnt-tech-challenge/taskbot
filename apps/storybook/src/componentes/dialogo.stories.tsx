import type { Meta, StoryObj } from "@storybook/react-vite";
import { Botao, Dialogo, type TipoDialogo } from "@taskbot/ui";
import { useState } from "react";

const textos: Record<TipoDialogo, { titulo: string; corpo: string; confirmar: string }> = {
  confirmacao: { titulo: "Aprovar 3 tarefas?", corpo: "As peças entram no robô da Lia agora.", confirmar: "Aprovar" },
  ajuda: { titulo: "Pedir ajuda?", corpo: "Um responsável recebe um aviso. A tarefa fica pausada.", confirmar: "Pedir ajuda" },
  celebracao: { titulo: "Peça nova!", corpo: "Você ganhou uma antena para o seu robô.", confirmar: "Ver na oficina" },
  manual: { titulo: "Manual desbloqueado", corpo: "Agora você pode montar o braço articulado.", confirmar: "Abrir manual" },
};

function Exemplo({ tipo }: { tipo: TipoDialogo }) {
  const [aberto, setAberto] = useState(false);
  const texto = textos[tipo];
  return (
    <>
      <Botao onClick={() => setAberto(true)}>Abrir diálogo</Botao>
      <Dialogo
        aberto={aberto}
        onFechar={() => setAberto(false)}
        tipo={tipo}
        titulo={texto.titulo}
        acoes={
          <>
            <Botao estilo="neutro" onClick={() => setAberto(false)}>
              Agora não
            </Botao>
            <Botao onClick={() => setAberto(false)}>{texto.confirmar}</Botao>
          </>
        }
      >
        <p>{texto.corpo}</p>
      </Dialogo>
    </>
  );
}

const meta = {
  title: "Componentes/Feedback/Diálogo",
  component: Exemplo,
  tags: ["autodocs"],
  args: { tipo: "confirmacao" },
  argTypes: { tipo: { control: "inline-radio", options: Object.keys(textos) } },
} satisfies Meta<typeof Exemplo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Prende o foco, fecha com Esc e devolve o foco ao botão. No celular, as ações ficam empilhadas. */
export const Confirmacao: Story = {};

export const PedirAjuda: Story = { args: { tipo: "ajuda" } };

export const Celebracao: Story = { args: { tipo: "celebracao" } };

export const ManualDesbloqueado: Story = { args: { tipo: "manual" } };
