import type { Meta, StoryObj } from "@storybook/react-vite";
import { Botao, Dialogo, Icone, Mascote, type NomeIcone } from "@taskbot/ui";
import { useState, type ReactNode } from "react";
import "./componentes.css";

function Exemplo({ render }: { render: (fechar: () => void) => { titulo: string; sobrelinha?: string; ilustracao?: ReactNode; corpo: ReactNode; acoes?: ReactNode } }) {
  const [aberto, setAberto] = useState(false);
  const fechar = () => setAberto(false);
  const d = render(fechar);
  return (
    <>
      <Botao onClick={() => setAberto(true)}>Abrir diálogo</Botao>
      <Dialogo aberto={aberto} onFechar={fechar} titulo={d.titulo} sobrelinha={d.sobrelinha} ilustracao={d.ilustracao} acoes={d.acoes}>
        {d.corpo}
      </Dialogo>
    </>
  );
}

const meta = {
  title: "Componentes/Feedback/Diálogo",
  component: Exemplo,
  tags: ["autodocs"],
} satisfies Meta<typeof Exemplo>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Área dos pais: alinhado à esquerda, ações à direita. Prende o foco, fecha com Esc e devolve o foco. */
export const Confirmacao: Story = {
  globals: { modo: "pais" },
  args: {
    render: (fechar) => ({
      titulo: 'Excluir "Regar as plantas"?',
      corpo: <p>A tarefa sai da rotina de Lia daqui para frente. As peças que ela já ganhou continuam com ela.</p>,
      acoes: (
        <>
          <Botao estilo="fantasma" onClick={fechar}>
            Cancelar
          </Botao>
          <Botao onClick={fechar}>Excluir tarefa</Botao>
        </>
      ),
    }),
  },
};

const motivos: { icone: NomeIcone; texto: string }[] = [
  { icone: "duvida", texto: "Não entendi o que fazer" },
  { icone: "dificil", texto: "Está difícil" },
  { icone: "caixaDeFerramentas", texto: "Falta um material" },
  { icone: "conversa", texto: "Quero conversar" },
];

/** Ateliê: mascote, texto centralizado e os motivos do pedido (conteúdo da tela, não do diálogo). */
export const PedirAjuda: Story = {
  globals: { modo: "atelie" },
  args: {
    render: (fechar) => ({
      titulo: "Tudo bem pedir ajuda",
      ilustracao: <Mascote expressao="pediuAjuda" tamanho={110} />,
      corpo: (
        <>
          <p>Vamos avisar seus responsáveis. Ninguém perde peças por pedir ajuda.</p>
          <div className="historia-motivos">
            {motivos.map((m) => (
              <button key={m.texto} type="button" className="historia-motivo" onClick={fechar}>
                <Icone nome={m.icone} tamanho={36} />
                {m.texto}
              </button>
            ))}
          </div>
          <Botao estilo="fantasma" onClick={fechar}>
            Voltar
          </Botao>
        </>
      ),
    }),
  },
};

export const Celebracao: Story = {
  globals: { modo: "atelie" },
  args: {
    render: (fechar) => ({
      titulo: "Hélice agora está Montada",
      sobrelinha: "Nova patente!",
      ilustracao: <Mascote expressao="comemoraComFaiscas" tamanho={130} />,
      corpo: <p>Faísca já consegue voar baixinho. A patente foi guardada na sua pasta de inventora.</p>,
      acoes: (
        <>
          <Botao onClick={fechar}>Ver na oficina</Botao>
          <Botao estilo="fantasma" onClick={fechar}>
            Fechar
          </Botao>
        </>
      ),
    }),
  },
};

/** Laboratório: alinhado à esquerda, ações à esquerda. */
export const ManualDesbloqueado: Story = {
  globals: { modo: "laboratorio" },
  args: {
    render: (fechar) => ({
      titulo: "Organização: Estável",
      sobrelinha: "Manual desbloqueado",
      ilustracao: <Mascote expressao="felizComCheck" tamanho={96} />,
      corpo: <p>Nova página no manual técnico do T-14: planeja a semana sem lembrete.</p>,
      acoes: (
        <>
          <Botao onClick={fechar}>Abrir habilidades</Botao>
          <Botao estilo="fantasma" onClick={fechar}>
            Fechar
          </Botao>
        </>
      ),
    }),
  },
};
