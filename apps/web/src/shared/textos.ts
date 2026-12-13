import type { Skill } from "@taskbot/domain";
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

export const hora = (quando: Date, fuso: string) =>
  new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: fuso }).format(quando);

export const horaCurta = (quando: Date, fuso: string) => hora(quando, fuso).replace(":", "h");
