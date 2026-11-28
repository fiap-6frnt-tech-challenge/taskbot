import type { Meta, StoryObj } from "@storybook/react-vite";
import "./previa.css";

function PreferencesPreview({ titulo, passos }: { titulo: string; passos: string }) {
  return (
    <article className="previa">
      <p className="previa-sobrelinha">Agora · noite</p>
      <h2 className="previa-titulo">{titulo}</h2>
      <p className="previa-texto">{passos}</p>
      <ul className="previa-selos" aria-label="Estados das tarefas">
        <li className="selo selo-feito">
          <span aria-hidden="true">✓</span> Feito
        </li>
        <li className="selo selo-aguardando">
          <span aria-hidden="true">⏳</span> Aguardando
        </li>
        <li className="selo selo-ajuda">
          <span aria-hidden="true">✋</span> Pediu ajuda
        </li>
      </ul>
      <button type="button" className="previa-botao">
        Começar
      </button>
    </article>
  );
}

const meta = {
  title: "Exemplos/Prévia das preferências",
  component: PreferencesPreview,
  tags: ["autodocs"],
  args: {
    titulo: "Arrumar a mochila",
    passos: "Conferir o horário, guardar os cadernos e fechar o zíper.",
  },
  parameters: {
    docs: {
      description: {
        component:
          "Cartão montado só com tokens, para conferir modo, tema, contraste, fonte, tamanho e baixo estímulo pela barra de ferramentas.",
      },
    },
  },
} satisfies Meta<typeof PreferencesPreview>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Atelie: Story = { name: "Ateliê", globals: { modo: "atelie" } };

export const Laboratorio: Story = {
  name: "Laboratório",
  globals: { modo: "laboratorio" },
  args: { titulo: "Revisar matemática para a prova", passos: "Ler o capítulo 4 e resolver 5 exercícios." },
};

export const HighContrastDark: Story = {
  name: "Alto contraste no escuro",
  globals: { modo: "atelie", tema: "escuro", contraste: "alto" },
};

export const Dyslexia: Story = {
  name: "Dislexia e fonte A++",
  globals: { modo: "atelie", fonte: "dislexia", nivelFonte: "3" },
};
