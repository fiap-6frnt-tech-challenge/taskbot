// Props e textos dos componentes de rotina, iguais na web e no nativo (@taskbot/ui-native importa daqui).
// Só tipos e constantes: nada de CSS, para o app conseguir importar.
import type { ReactNode } from "react";
import type { SkillColorKey } from "@taskbot/design-tokens";
import type { ICONES, MASCOTE } from "./ilustracoes";

type NomeDoIcone = keyof typeof ICONES;
type Expressao = keyof typeof MASCOTE;
type Estilo = "primario" | "suave";

/** Estados gravados e situações calculadas da ocorrência (docs/regras-de-tarefas.md, seção 2). */
export type StatusTarefa =
  | "a_fazer"
  | "em_andamento"
  | "pausada"
  | "pausada_ajuda"
  | "aguardando"
  | "em_revisao"
  | "feita"
  | "adiada"
  | "cancelada"
  | "nao_realizada";

/** Estados do Cartão de tarefa no Figma. Não há estado de atraso nem de castigo (ADR-001). */
export type EstadoDoCartao = "a_fazer" | "em_andamento" | "pausada" | "pausada_ajuda" | "aguardando" | "em_revisao" | "feita";

/** Como a criança fez a tarefa, escolhido pelo responsável ao aprovar (o `Autonomy` do domínio). */
export type Autonomia = "sozinho" | "com_lembrete" | "com_ajuda";

export const AUTONOMIAS: readonly { valor: Autonomia; rotulo: string }[] = [
  { valor: "sozinho", rotulo: "Fez sozinho" },
  { valor: "com_lembrete", rotulo: "Com lembrete" },
  { valor: "com_ajuda", rotulo: "Com ajuda" },
];

/** Nível da habilidade no Laboratório ("Estudos · Nv 2 · Beta"); `progresso` vai de 0 a 1. */
export interface NivelDaHabilidade {
  texto: string;
  progresso: number;
}

export interface CartaoDeTarefaProps {
  titulo: string;
  icone: NomeDoIcone;
  habilidade: SkillColorKey;
  estado: EstadoDoCartao;
  /** Etapas feitas e total, para a barra e o "Passo 2 de 5". */
  feitas: number;
  total: number;
  /** Ateliê: o que fazer no passo atual ("Tire tudo da mochila"). */
  passo?: string;
  /** Ateliê: "10 min". */
  duracao?: string;
  pecas: number;
  /** Laboratório: "Prazo: qui, 18h · 25 min · Escola". */
  detalhe?: string;
  /** Laboratório. */
  nivel?: NivelDaHabilidade;
  /** Começar, Fiz este passo, Continuar ou Voltar à tarefa, conforme o estado. */
  onAcao?: () => void;
  /** Troca o texto do botão do estado, ex.: "Terminei" no último passo. */
  rotuloAcao?: string;
  /** Giro no botão enquanto a ação anterior não termina. */
  carregando?: boolean;
  /** Modo simples: título e botão maiores. */
  grande?: boolean;
}

interface Acao {
  rotulo: string;
  estilo: Estilo;
}

/** Textos do Figma por estado. O Ateliê fala mais; o Laboratório é mais curto. */
export const CARTAO_DE_TAREFA: Record<
  EstadoDoCartao,
  {
    fala: string;
    mascote: Expressao;
    /** Legenda do passo no Ateliê; sem ela, vale o `passo` do cartão. */
    legenda?: string;
    acao?: { atelie: Acao; laboratorio: Acao };
    aviso?: { atelie: string; laboratorio: string };
    carimbo?: "enviado" | "aprovado";
  }
> = {
  a_fazer: {
    fala: "Vamos juntos?",
    mascote: "feliz",
    acao: { atelie: { rotulo: "Começar", estilo: "primario" }, laboratorio: { rotulo: "Começar", estilo: "primario" } },
  },
  em_andamento: {
    fala: "Você está indo bem!",
    mascote: "incentivo",
    acao: { atelie: { rotulo: "Fiz este passo", estilo: "primario" }, laboratorio: { rotulo: "Continuar", estilo: "suave" } },
  },
  pausada: {
    fala: "Vamos continuar?",
    mascote: "incentivo",
    acao: { atelie: { rotulo: "Continuar", estilo: "suave" }, laboratorio: { rotulo: "Continuar", estilo: "suave" } },
  },
  pausada_ajuda: {
    fala: "Já avisei!",
    mascote: "pediuAjuda",
    legenda: "Um adulto foi avisado e já vem ajudar",
    acao: { atelie: { rotulo: "Voltar à tarefa", estilo: "suave" }, laboratorio: { rotulo: "Voltar", estilo: "suave" } },
    aviso: {
      atelie: "Pedido de ajuda enviado. Pode respirar, ninguém perde nada por pedir ajuda.",
      laboratorio: "Pedido de ajuda enviado ao responsável.",
    },
  },
  aguardando: {
    fala: "Enviado!",
    mascote: "esperando",
    legenda: "Esperando o responsável confirmar",
    carimbo: "enviado",
  },
  em_revisao: {
    fala: "Quase lá!",
    mascote: "incentivo",
    legenda: "Seu responsável quer ver com você",
    acao: { atelie: { rotulo: "Continuar", estilo: "suave" }, laboratorio: { rotulo: "Continuar", estilo: "suave" } },
    aviso: {
      atelie: "Vamos olhar juntos? Depois é só enviar de novo.",
      laboratorio: "Seu responsável pediu para revisarem juntos. Depois, é só enviar de novo.",
    },
  },
  feita: {
    fala: "Uhul, aprovado!",
    mascote: "felizComCheck",
    legenda: "Mais uma peça para o seu robô!",
    carimbo: "aprovado",
  },
};

/** "Passo 3 de 5" ou, com tudo feito, "Todos os passos feitos". */
export function tituloDoPasso(feitas: number, total: number): string {
  return feitas >= total ? "Todos os passos feitos" : `Passo ${feitas + 1} de ${total}`;
}

export const textoDePecas = (quantidade: number) => `${quantidade} ${quantidade === 1 ? "peça" : "peças"}`;

/** Item da linha do tempo do Ateliê (Meu dia). */
export interface ItemDaLinhaDoTempoProps {
  titulo: string;
  icone: NomeDoIcone;
  habilidade: SkillColorKey;
  /** "07:10 · 3 min · 2 peças". */
  detalhe: string;
  status: StatusTarefa;
}

/** Linha de missão do Laboratório. */
export interface LinhaDeMissaoProps {
  horario: string;
  titulo: string;
  icone: NomeDoIcone;
  habilidade: SkillColorKey;
  /** "Até 23:59 · portal da escola · 30 min · 6 peças". */
  detalhe: string;
  nivel: NivelDaHabilidade;
  /** Iniciar mostra o botão; Concluída, o carimbo; Enviada, o selo de aguardando. */
  acao: "iniciar" | "concluida" | "enviada";
  onIniciar?: () => void;
}

/** Linha de tarefa da área dos pais (rotina do dia). As ações (Confirmar, Adiar, Hoje não) vêm de quem usa. */
export interface LinhaDeTarefaProps {
  titulo: string;
  icone: NomeDoIcone;
  /** "07:25 · Manhã · Responsável confirma". */
  detalhe: string;
  status: StatusTarefa;
  /** Ex.: "Adiada para sex". */
  textoDoStatus?: string;
  acoes?: ReactNode;
}

/** Linha da fila de confirmação: marca para aprovar em lote, escolhe a autonomia e aprova. */
export interface LinhaDeAprovacaoProps {
  /** "Arrumar a mochila · Lia". */
  titulo: string;
  icone: NomeDoIcone;
  /** "Enviada às 07:31 · 3 peças · Organização". */
  detalhe: string;
  autonomia: Autonomia;
  onAutonomia: (autonomia: Autonomia) => void;
  pediuAjuda?: boolean;
  selecionada: boolean;
  onSelecionar: (selecionada: boolean) => void;
  /** Sem ela, o botão não aparece: nos dias que passaram, a tarefa só pode ser aprovada (ADR-001). */
  onRevisar?: () => void;
  onAprovar: () => void;
  acao?: "aprovando" | "revisando";
}

/** Número de resumo. Na área dos pais, `tom` pinta o valor com a cor de status. */
export interface CartaoDeEstatisticaProps {
  valor: string;
  rotulo: string;
  tom?: "feito" | "aguardando" | "ajuda";
}
