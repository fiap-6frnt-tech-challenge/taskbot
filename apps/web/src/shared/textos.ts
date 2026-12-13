import type { InterfaceMode, SchoolEventKind, Skill } from "@taskbot/domain";
import type { NomeIcone } from "@taskbot/ui";
import { ICONES } from "@taskbot/ui/ilustracoes";

export const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

export const HABILIDADES: Record<Skill, string> = {
  estudos: "Estudos",
  organizacao: "Organização",
  autocuidado: "Autocuidado",
  casa: "Ajudar em casa",
};

export const PECAS: Record<Skill, string> = {
  organizacao: "Hélice",
  autocuidado: "Braços",
  estudos: "Antena",
  casa: "Coração do peito",
};

export const iconeOuPadrao = (nome: string | undefined): NomeIcone => (nome && nome in ICONES ? (nome as NomeIcone) : "estrela");

export const INTERFACES: Record<InterfaceMode, string> = {
  atelie: "Ateliê (6 a 10 anos)",
  laboratorio: "Laboratório (11 a 18 anos)",
};

export const TIPOS_DE_COMPROMISSO: Record<SchoolEventKind, string> = { prova: "Prova", entrega: "Entrega", evento: "Evento" };

export const DIAS_DA_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
export const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"] as const;

// Datas AAAA-MM-DD lidas como calendário: o fuso da máquina não muda o dia
export const diaDaSemana = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay();

export const hora = (quando: Date, fuso: string) =>
  new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: fuso }).format(quando);

export const horaCurta = (quando: Date, fuso: string) => hora(quando, fuso).replace(":", "h");
