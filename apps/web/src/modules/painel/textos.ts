import type { DayStatus, InterfaceMode, PieceLevel, Skill, TodayItem } from "@taskbot/domain";
import type { NomeIcone, StatusTarefa } from "@taskbot/ui";
import { ICONES } from "@taskbot/ui/ilustracoes";

const DIAS_DA_SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const DIAS_POR_EXTENSO = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// Datas AAAA-MM-DD lidas como calendário: o fuso da máquina não muda o dia
const partes = (iso: string) => ({ ano: Number(iso.slice(0, 4)), mes: Number(iso.slice(5, 7)), dia: Number(iso.slice(8, 10)) });
const diaDaSemana = (iso: string) => new Date(`${iso}T12:00:00Z`).getUTCDay();
const diasEntre = (de: string, ate: string) => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000);
const doisDigitos = (n: number) => String(n).padStart(2, "0");

export const plural = (n: number, um: string, varios: string) => (n === 1 ? um : varios);

export const rotuloDoDia = (iso: string) => `${DIAS_DA_SEMANA[diaDaSemana(iso)]} ${partes(iso).dia}`;

export function diaPorExtenso(iso: string) {
  const { dia, mes } = partes(iso);
  return `${DIAS_POR_EXTENSO[diaDaSemana(iso)]}, ${dia} de ${MESES[mes - 1]}`;
}

export function periodoDaSemana(inicio: string, fim: string) {
  const a = partes(inicio);
  const b = partes(fim);
  if (a.mes === b.mes) return `${a.dia} a ${b.dia} de ${MESES[b.mes - 1]}`;
  const ano = a.ano !== b.ano ? ` de ${a.ano}` : "";
  return `${a.dia} de ${MESES[a.mes - 1]}${ano} a ${b.dia} de ${MESES[b.mes - 1]}`;
}

/** "sex"; a 7 dias ou mais, com a data ("qui, 10/12"), porque o dia da semana se repete. */
export function diaCurto(iso: string, hoje: string) {
  const nome = DIAS_DA_SEMANA[diaDaSemana(iso)]!.toLowerCase();
  const { dia, mes } = partes(iso);
  return Math.abs(diasEntre(hoje, iso)) < 7 ? nome : `${nome}, ${doisDigitos(dia)}/${doisDigitos(mes)}`;
}

export function opcaoDeData(iso: string) {
  const { dia, mes } = partes(iso);
  return `${DIAS_DA_SEMANA[diaDaSemana(iso)]}, ${doisDigitos(dia)}/${doisDigitos(mes)}`;
}

export const totalDoDia = (d: DayStatus) => d.feito + d.aguardando + d.pendente + d.naoRealizada;

export function resumoDoDia(d: DayStatus) {
  const total = totalDoDia(d);
  if (total === 0) return "Sem tarefas";
  return [
    `${d.feito} de ${total} ${plural(total, "feita", "feitas")}`,
    d.aguardando ? `${d.aguardando} aguardando confirmação` : null,
    d.pendente ? `${d.pendente} ${plural(d.pendente, "pendente", "pendentes")}` : null,
    d.naoRealizada ? `${d.naoRealizada} ${plural(d.naoRealizada, "não realizada", "não realizadas")}` : null,
  ]
    .filter(Boolean)
    .join(", ");
}

export const PERIODOS = { manha: "Manhã", tarde: "Tarde", noite: "Noite" } as const;

export const HABILIDADES: Record<Skill, string> = {
  estudos: "Estudos",
  organizacao: "Organização",
  autocuidado: "Autocuidado",
  casa: "Ajudar em casa",
};

export const ORDEM_DAS_HABILIDADES: readonly Skill[] = ["autocuidado", "organizacao", "estudos", "casa"];

export const PECAS: Record<Skill, string> = {
  organizacao: "Hélice",
  autocuidado: "Braços",
  estudos: "Antena",
  casa: "Coração do peito",
};

export const NIVEIS: Record<InterfaceMode, Record<PieceLevel, string>> = {
  atelie: { 1: "Rascunho", 2: "Montado", 3: "Funcionando", 4: "Turbo" },
  laboratorio: { 1: "Protótipo", 2: "Beta", 3: "Estável", 4: "Avançado" },
};

export const INTERFACES: Record<InterfaceMode, string> = {
  atelie: "Ateliê (6 a 10 anos)",
  laboratorio: "Laboratório (11 a 18 anos)",
};

export function textoDoDominio(dominio: { own: number; total: number } | null) {
  if (!dominio) return "Ainda sem tarefas nas últimas 4 semanas";
  return `${dominio.own} de ${dominio.total} ${plural(dominio.total, "vez", "vezes")} por conta própria`;
}

export function statusDaLinha(item: TodayItem): StatusTarefa {
  return item.situation === "pausada" && item.helpRequested ? "pausada_ajuda" : item.situation;
}

export function iconeDaLinha(item: TodayItem): NomeIcone {
  const nome = item.choice?.icon ?? item.task.icon;
  return nome in ICONES ? (nome as NomeIcone) : "estrela";
}

export function detalheDaLinha(item: TodayItem, hoje: string) {
  const { task } = item;
  return [
    item.date !== hoje ? `Adiada de ${diaCurto(item.date, hoje)}` : null,
    task.choices ? (item.choice ? `Escolheu ${item.choice.title}` : "Eu escolho · ainda não escolheu") : null,
    task.time ?? null,
    PERIODOS[task.period],
    task.confirmation === "automatica" ? "Automática" : "Responsável confirma",
  ]
    .filter(Boolean)
    .join(" · ");
}
