// Props e textos dos componentes de conquista, iguais na web e no nativo (@taskbot/ui-native importa daqui).
// Só tipos e constantes: nada de CSS, para o app conseguir importar.
import type { ReactNode } from "react";
import type { SkillColorKey } from "@taskbot/design-tokens";
import type { ICONES } from "./ilustracoes";
import type { PecaRaraDoRobo } from "./mascote";

type NomeDoIcone = keyof typeof ICONES;
export type NivelDaPeca = 1 | 2 | 3 | 4;

export const HABILIDADES_DO_ROBO: Record<SkillColorKey, string> = {
  organizacao: "Organização",
  autocuidado: "Autocuidado",
  estudos: "Estudos",
  casa: "Ajudar em casa",
};

/** gamificacao.md, seção 3. */
export const PECAS_DO_ROBO: Record<SkillColorKey, string> = {
  organizacao: "Hélice",
  autocuidado: "Braços",
  estudos: "Antena",
  casa: "Coração do peito",
};

export const ICONES_DAS_PECAS: Record<SkillColorKey, NomeDoIcone> = {
  organizacao: "helice",
  autocuidado: "braco",
  estudos: "antena",
  casa: "nucleo",
};

export const ESTAGIOS: Record<"atelie" | "laboratorio", Record<NivelDaPeca, string>> = {
  atelie: { 1: "Rascunho", 2: "Montado", 3: "Funcionando", 4: "Turbo" },
  laboratorio: { 1: "Protótipo", 2: "Beta", 3: "Estável", 4: "Avançado" },
};

/** Nomes dos níveis (gamificacao.md, seção 6), sem gênero. */
export const NOMES_DOS_NIVEIS: Record<SkillColorKey, Record<NivelDaPeca, string>> = {
  organizacao: { 1: "Arruma o próprio espaço", 2: "Prepara o material", 3: "Planeja a semana sem lembrete", 4: "Organiza a agenda escolar" },
  autocuidado: { 1: "Lembra da própria higiene", 2: "Cuida da própria rotina", 3: "Ajusta o horário de dormir", 4: "Autonomia total" },
  estudos: { 1: "Estuda com lembrete", 2: "Faz blocos de estudo", 3: "Revisa antes da prova", 4: "Planeja os estudos" },
  casa: { 1: "Ajuda quando pedem", 2: "Faz a sua parte", 3: "Percebe o que precisa", 4: "Cuida da casa junto" },
};

/** Catálogo das patentes (gamificacao.md, seção 9). */
export const TITULOS_DAS_PATENTES: Record<SkillColorKey, Record<2 | 3 | 4, string>> = {
  organizacao: { 2: "Hélice de arrumar", 3: "Hélice que gira sozinha", 4: "Hélice turbo de planejar" },
  autocuidado: { 2: "Braços de rotina da manhã", 3: "Braços de cuidar de si", 4: "Braços turbo de autonomia" },
  estudos: { 2: "Antena de estudar", 3: "Antena de foco", 4: "Antena turbo de planejar" },
  casa: { 2: "Coração que ajuda", 3: "Coração que percebe", 4: "Coração turbo da casa" },
};

export const PECAS_RARAS: Record<PecaRaraDoRobo, { nome: string; criterio: string; icone: NomeDoIcone }> = {
  adesivo_estrela: { nome: "Adesivo estrela", criterio: "Pediu ajuda e terminou a tarefa", icone: "estrela" },
  antena_dourada: { nome: "Antena dourada", criterio: "7 dias com tarefas feitas por conta própria", icone: "antena" },
  oculos_aurora: { nome: "Óculos aurora", criterio: "Primeira peça no nível máximo", icone: "oculos" },
};

export const ORDEM_DAS_RARAS: readonly PecaRaraDoRobo[] = ["adesivo_estrela", "antena_dourada", "oculos_aurora"];

export const FAMILIA_EM_EQUIPE = { titulo: "Família em equipe", descricao: "Todos ajudaram na mesma semana" };

export const numeroDaPatente = (numero: number) => `Nº ${String(numero).padStart(3, "0")}`;

/** "Hélice · Organização · Turbo" no Ateliê; "Hélice · Organização · Nv 4 · Avançado" no Laboratório. */
export function textoDaPeca(habilidade: SkillColorKey, nivel: NivelDaPeca, modo: "atelie" | "laboratorio") {
  const estagio = modo === "atelie" ? ESTAGIOS.atelie[nivel] : `Nv ${nivel} · ${ESTAGIOS.laboratorio[nivel]}`;
  return `${PECAS_DO_ROBO[habilidade]} · ${HABILIDADES_DO_ROBO[habilidade]} · ${estagio}`;
}

/** Patente de inventor (Ateliê). Bloqueada não diz qual é: "Patente secreta". */
export type PatenteProps =
  | { estado: "ganha"; habilidade: SkillColorKey; nivel: 2 | 3 | 4; numero: number; assinatura: string }
  | { estado: "bloqueada" };

/** Página do manual técnico (Laboratório). A Nv 1 de cada habilidade já vem aberta. */
export interface PaginaDoManualProps {
  habilidade: SkillColorKey;
  nivel: NivelDaPeca;
  aberta: boolean;
}

export interface PecaRaraProps {
  peca: PecaRaraDoRobo;
  ganha: boolean;
}

export interface SeloDeFamiliaProps {
  titulo: string;
  descricao?: string;
  ganho: boolean;
}

export interface PecaDaVitrine {
  habilidade: SkillColorKey;
  nivel: NivelDaPeca;
}

export interface VitrineDoRoboProps {
  legenda: string;
  pecas: readonly PecaDaVitrine[];
  /** O robô montado (`<RoboMontado />`). */
  robo: ReactNode;
}
