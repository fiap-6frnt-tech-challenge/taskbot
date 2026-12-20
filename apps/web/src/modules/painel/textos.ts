import type { AchievementKey, DayStatus, InterfaceMode, PieceLevel, Skill, TodayItem } from "@taskbot/domain";
import type { NomeIcone, StatusTarefa } from "@taskbot/ui";
import { diaDaSemana, DIAS_DA_SEMANA, HABILIDADES, iconeOuPadrao, MESES, PECAS, plural } from "@/shared/textos";

const DIAS_POR_EXTENSO = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

const partes = (iso: string) => ({ ano: Number(iso.slice(0, 4)), mes: Number(iso.slice(5, 7)), dia: Number(iso.slice(8, 10)) });
const diasEntre = (de: string, ate: string) => Math.round((Date.parse(`${ate}T12:00:00Z`) - Date.parse(`${de}T12:00:00Z`)) / 86_400_000);
const doisDigitos = (n: number) => String(n).padStart(2, "0");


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


export const ORDEM_DAS_HABILIDADES: readonly Skill[] = ["autocuidado", "organizacao", "estudos", "casa"];


export const NIVEIS: Record<InterfaceMode, Record<PieceLevel, string>> = {
  atelie: { 1: "Rascunho", 2: "Montado", 3: "Funcionando", 4: "Turbo" },
  laboratorio: { 1: "Protótipo", 2: "Beta", 3: "Estável", 4: "Avançado" },
};

const RARAS: Record<string, string> = { adesivo_estrela: "Adesivo estrela", antena_dourada: "Antena dourada", oculos_aurora: "Óculos aurora" };

/** Patente (Ateliê) ou página do manual (Laboratório), peça rara e selo de família, como a criança vê. */
export function nomeDaConquista(chave: AchievementKey, modo: InterfaceMode, experiencias: Readonly<Record<string, string>>) {
  const [tipo, a, b] = chave.split(":");
  if (tipo === "nivel") {
    const skill = a as Skill;
    const nivel = Number(b) as PieceLevel;
    return modo === "atelie"
      ? `Patente · ${PECAS[skill]} ${NIVEIS.atelie[nivel]}`
      : `Página do manual · ${HABILIDADES[skill]} Nv ${nivel}`;
  }
  if (tipo === "rara") return `Peça rara · ${RARAS[a!] ?? a}`;
  if (chave === "selo:familia_em_equipe") return "Selo de família · Família em equipe";
  return `Selo de família · ${experiencias[a!] ?? "Experiência em família"}`;
}

export function textoDoDominio(dominio: { own: number; total: number } | null) {
  if (!dominio) return "Ainda sem tarefas nas últimas 4 semanas";
  return `${dominio.own} de ${dominio.total} ${plural(dominio.total, "vez", "vezes")} por conta própria`;
}

export function statusDaLinha(item: TodayItem): StatusTarefa {
  return item.situation === "pausada" && item.helpRequested ? "pausada_ajuda" : item.situation;
}

export const iconeDaLinha = (item: TodayItem): NomeIcone => iconeOuPadrao(item.choice?.icon ?? item.task.icon);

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
