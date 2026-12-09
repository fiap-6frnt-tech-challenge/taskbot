import type { DayPeriod, Recurrence, Skill, Task, TaskFields, TaskStep, Weekday } from "@taskbot/domain";

/**
 * Textos e leitura do formulário "Editar tarefa". Sem Next nem React: a Server Action lê com
 * `lerTarefa` e quem valida é o domínio (`dados_invalidos` com o nome do campo).
 */

// shortcut: o adaptador Supabase ainda não tem as portas v2 de tarefas; sai quando o S1-03 entregar
export const SEM_TAREFAS_V2 = "A rotina combinada ainda não está ligada ao banco. Por enquanto, ela funciona no modo demonstração.";

/** Os ícones Duotone de tarefa do Figma, na ordem da página "Ícones Duotone". */
export const ICONES_DE_TAREFA = [
  { nome: "lapis", rotulo: "Lápis" },
  { nome: "escovaDeDentes", rotulo: "Escova de dentes" },
  { nome: "mochila", rotulo: "Mochila" },
  { nome: "planta", rotulo: "Planta" },
  { nome: "frasco", rotulo: "Frasco" },
  { nome: "pergaminho", rotulo: "Pergaminho" },
  { nome: "louca", rotulo: "Louça" },
  { nome: "calendario", rotulo: "Calendário" },
  { nome: "livro", rotulo: "Livro" },
  { nome: "brilho", rotulo: "Brilho" },
  { nome: "banho", rotulo: "Banho" },
  { nome: "camiseta", rotulo: "Camiseta" },
  { nome: "cama", rotulo: "Cama" },
  { nome: "correr", rotulo: "Correr" },
  { nome: "reciclar", rotulo: "Reciclar" },
  { nome: "quebraCabeca", rotulo: "Quebra-cabeça" },
  { nome: "paleta", rotulo: "Paleta" },
  { nome: "frigideira", rotulo: "Frigideira" },
  { nome: "violao", rotulo: "Violão" },
  { nome: "bola", rotulo: "Bola" },
  { nome: "estrela", rotulo: "Estrela" },
] as const;

export const HABILIDADES: Record<Skill, string> = {
  estudos: "Estudos",
  organizacao: "Organização",
  autocuidado: "Autocuidado",
  casa: "Ajudar em casa",
};

export const PERIODOS: Record<DayPeriod, string> = { manha: "Manhã", tarde: "Tarde", noite: "Noite" };

/** Segunda primeiro, como no Figma. */
export const DIAS: readonly { valor: Weekday; rotulo: string }[] = [
  { valor: 1, rotulo: "Seg" },
  { valor: 2, rotulo: "Ter" },
  { valor: 3, rotulo: "Qua" },
  { valor: 4, rotulo: "Qui" },
  { valor: 5, rotulo: "Sex" },
  { valor: 6, rotulo: "Sáb" },
  { valor: 0, rotulo: "Dom" },
];

export type CampoDaTarefa =
  | "titulo"
  | "icone"
  | "crianca"
  | "habilidade"
  | "periodo"
  | "horario"
  | "minutos"
  | "pecas"
  | "recorrencia"
  | "confirmacao"
  | "etapas"
  | "opcoes";

/** Campo do domínio (`dados_invalidos`) → campo do formulário e mensagem, com as regras da seção 7. */
export const ERROS_DOS_CAMPOS: Record<string, { campo: CampoDaTarefa; mensagem: string }> = {
  title: { campo: "titulo", mensagem: "Escreva o título, com até 60 caracteres." },
  icon: { campo: "icone", mensagem: "Escolha um ícone." },
  skill: { campo: "habilidade", mensagem: "Escolha a categoria." },
  period: { campo: "periodo", mensagem: "Escolha o período." },
  time: { campo: "horario", mensagem: "Use um horário dentro do período: manhã até 11:59, tarde de 12:00 a 17:59 e noite a partir de 18:00." },
  durationMinutes: { campo: "minutos", mensagem: "Use de 1 a 120 minutos, ou deixe em branco." },
  pieces: { campo: "pecas", mensagem: "Use um número inteiro de 1 a 10." },
  confirmation: { campo: "confirmacao", mensagem: "Escolha o nível de confirmação." },
  steps: { campo: "etapas", mensagem: "Use até 10 etapas, uma por linha, com até 80 caracteres cada." },
  choices: { campo: "opcoes", mensagem: "Preencha as 3 opções, cada uma com título de até 40 caracteres e ícone." },
  recurrence: { campo: "recorrencia", mensagem: "Marque pelo menos um dia, ou escolha uma data de hoje em diante." },
};

/** O horário recusado, dito para o período escolhido (a mensagem geral não cabe na coluna estreita). */
export const HORARIO_DO_PERIODO: Record<string, string> = {
  manha: "De manhã, use um horário até 11:59.",
  tarde: "À tarde, use um horário de 12:00 a 17:59.",
  noite: "À noite, use um horário a partir de 18:00.",
};

export interface EstadoDoEditor {
  /** Mensagem geral, anunciada pelo leitor de tela. */
  erro?: string;
  erros?: Partial<Record<CampoDaTarefa, string>>;
  /** "Esta tarefa foi alterada por Caio às 18h05", com o link para recarregar. */
  conflito?: { mensagem: string; recarregar: string };
}

function texto(form: FormData, campo: string) {
  const valor = form.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
}

/** Vazio vira `undefined`; o resto vira número, e o domínio recusa o que não for válido. */
function numero(valor: string) {
  return valor === "" ? undefined : Number(valor);
}

function recorrencia(form: FormData): Recurrence {
  if (texto(form, "repeticao") === "uma_vez") return { kind: "uma_vez", date: texto(form, "data") };
  const dias = form.getAll("dias").map(Number) as Weekday[];
  return { kind: "semanal", weekdays: dias };
}

/**
 * Monta os campos da tarefa. Nas etapas que continuam com o mesmo título, mantém a duração que a
 * versão anterior tinha (o formulário não edita a duração de cada etapa).
 */
export function lerTarefa(form: FormData, familyId: string, anterior?: Task): TaskFields {
  const minutos = numero(texto(form, "minutos"));
  const horario = texto(form, "horario");
  const base = {
    familyId,
    childId: texto(form, "crianca"),
    title: texto(form, "titulo"),
    icon: texto(form, "icone"),
    skill: texto(form, "habilidade") as Skill,
    period: texto(form, "periodo") as DayPeriod,
    ...(horario ? { time: horario } : {}),
    ...(minutos !== undefined ? { durationMinutes: minutos } : {}),
    pieces: numero(texto(form, "pecas")) ?? Number.NaN,
    recurrence: recorrencia(form),
    confirmation: texto(form, "confirmacao") as TaskFields["confirmation"],
    freeOrder: form.get("ordemLivre") === "sim",
  };
  if (form.get("euEscolho") === "sim") {
    const opcoes = [0, 1, 2].map((i) => {
      const dica = texto(form, `opcao${i}Dica`);
      return { title: texto(form, `opcao${i}Titulo`), icon: texto(form, `opcao${i}Icone`), ...(dica ? { hint: dica } : {}) };
    });
    return { ...base, steps: [], choices: opcoes as NonNullable<TaskFields["choices"]> };
  }
  const steps: TaskStep[] = texto(form, "etapas")
    .split("\n")
    .map((linha) => linha.trim())
    .filter(Boolean)
    .map((title) => {
      const durationSeconds = anterior?.steps.find((s) => s.title === title)?.durationSeconds;
      return durationSeconds ? { title, durationSeconds } : { title };
    });
  return { ...base, steps };
}

/** "Todo dia", "Seg a Sex", "Ter, Qui" ou "Única · 12/12". */
export function resumoDaRecorrencia(r: Recurrence): string {
  if (r.kind === "diaria") return "Todo dia";
  if (r.kind === "uma_vez") return `Única · ${r.date.slice(8, 10)}/${r.date.slice(5, 7)}`;
  const marcados = DIAS.map((d, i) => (r.weekdays.includes(d.valor) ? i : -1)).filter((i) => i >= 0);
  const seguidos = marcados.length >= 3 && marcados.every((i, k) => k === 0 || i === marcados[k - 1]! + 1);
  if (seguidos) return `${DIAS[marcados[0]!]!.rotulo} a ${DIAS[marcados.at(-1)!]!.rotulo}`;
  return marcados.map((i) => DIAS[i]!.rotulo).join(", ");
}

/** A linha de baixo na lista: "Estudos · 5 etapas · ordem livre · responsável confirma". */
export function detalheDaTarefa(t: Task): string {
  const etapas = t.steps.length === 1 ? "1 etapa" : `${t.steps.length} etapas`;
  return [
    HABILIDADES[t.skill],
    t.choices ? "escolha 1 de 3" : t.steps.length ? etapas : null,
    t.freeOrder ? "ordem livre" : null,
    t.confirmation === "automatica" ? "automática" : "responsável confirma",
  ]
    .filter(Boolean)
    .join(" · ");
}

/** "18h05", no fuso da família. */
export function horaCurta(quando: Date, fuso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: fuso }).format(quando).replace(":", "h");
}
