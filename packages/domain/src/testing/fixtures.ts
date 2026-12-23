import { DEFAULT_PREFERENCES, type Child, type Guardian, type LedgerEntry, type Reward, type SchoolEvent, type Task, type TaskOccurrence } from "../entities";

/** Família de demonstração usada no vídeo: Lia (Ateliê) e Theo (Laboratório). */
export const familiaSouza = { id: "fam-souza", name: "Família Souza", timezone: "America/Sao_Paulo" };

export const responsaveis: Guardian[] = [
  { id: "resp-ana", familyId: familiaSouza.id, name: "Ana", email: "ana@example.com" },
  { id: "resp-caio", familyId: familiaSouza.id, name: "Caio", email: "caio@example.com" },
];

export const lia: Child = {
  id: "crianca-lia",
  familyId: familiaSouza.id,
  name: "Lia",
  birthDate: new Date(2018, 3, 12),
  preferences: DEFAULT_PREFERENCES,
  robotName: "Faísca",
  robotColor: "rosa",
  schoolYear: "3º ano · Fund. I",
};

export const theo: Child = {
  id: "crianca-theo",
  familyId: familiaSouza.id,
  name: "Theo",
  birthDate: new Date(2013, 8, 2),
  preferences: DEFAULT_PREFERENCES,
  robotName: "T-14",
  robotColor: "aqua",
  schoolYear: "8º ano · Fund. II",
};

export const tarefasDemo: Task[] = [
  {
    id: "tarefa-mochila",
    seriesId: "tarefa-mochila",
    startsOn: "2026-11-30",
    version: 1,
    familyId: familiaSouza.id,
    childId: lia.id,
    title: "Arrumar a mochila",
    icon: "mochila",
    skill: "organizacao",
    steps: [{ title: "Conferir o horário" }, { title: "Guardar cadernos" }, { title: "Fechar o zíper" }],
    recurrence: { kind: "semanal", weekdays: [1, 2, 3, 4, 5] },
    period: "noite",
    time: "19:30",
    confirmation: "responsavel",
    pieces: 3,
    freeOrder: false,
  },
  {
    id: "tarefa-dentes",
    seriesId: "tarefa-dentes",
    startsOn: "2026-11-30",
    version: 1,
    familyId: familiaSouza.id,
    childId: lia.id,
    title: "Escovar os dentes",
    icon: "escovaDeDentes",
    skill: "autocuidado",
    steps: [{ title: "Pasta na escova" }, { title: "Escovar", durationSeconds: 120 }, { title: "Enxaguar" }],
    recurrence: { kind: "diaria" },
    period: "manha",
    time: "07:10",
    confirmation: "automatica",
    pieces: 1,
    freeOrder: false,
  },
  {
    id: "tarefa-atividade-noite", seriesId: "tarefa-atividade-noite", startsOn: "2026-11-30", version: 1,
    familyId: familiaSouza.id, childId: lia.id, title: "Atividade da noite", icon: "estrela", skill: "casa",
    steps: [], recurrence: { kind: "diaria" }, period: "noite", time: "19:00", confirmation: "responsavel",
    pieces: 3, freeOrder: false,
    choices: [
      { title: "Montar quebra-cabeça", icon: "quebraCabeca" },
      { title: "Desenhar uma invenção", icon: "lapis" },
      { title: "Ajudar no jantar", icon: "frigideira" },
    ],
  },
];

export const recompensasDemo: Reward[] = [
  { id: "rec-filme", familyId: familiaSouza.id, title: "Escolher o filme da sexta", icon: "ingresso", cost: 10, familySeal: false },
  { id: "rec-cozinhar", familyId: familiaSouza.id, title: "Cozinhar juntos", icon: "frigideira", cost: 35, familySeal: true },
  { id: "rec-parque", familyId: familiaSouza.id, title: "Passeio no parque", icon: "planta", cost: 50, familySeal: false },
];

/** Saldo inicial (Lia 12, Theo 30) como lançamentos de tarefas passadas, sem ajuste manual. */
function tarefasPassadas(childId: string, guardianId: string, pieces: number, count: number, firstDay: number): LedgerEntry[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `lanc-${childId}-${i + 1}`,
    childId,
    kind: "tarefa",
    amount: pieces,
    refId: `ocorrencia-passada-${childId}-${i + 1}`,
    seq: 1,
    createdBy: guardianId,
    createdAt: new Date(2026, 10, firstDay + i, 19, 30),
  }));
}

export const lancamentosDemo: LedgerEntry[] = [
  ...tarefasPassadas(lia.id, "resp-ana", 3, 4, 23),
  ...tarefasPassadas(theo.id, "resp-caio", 5, 6, 23),
];

/**
 * Pontos de partida (Lia 90 em Organização, Theo 40 em Estudos) como uma ocorrência passada de cada um.
 * shortcut: os pontos acumulados antes da demonstração não seguem 25/12/6 (40 não sai dessa soma); são o ponto de partida do roteiro.
 * Com 90, aprovar a mochila como "Fez sozinho" leva a Hélice ao Nv 2 (G1).
 */
export const ocorrenciasDemo: TaskOccurrence[] = [
  { childId: lia.id, skill: "organizacao", xp: 90 },
  { childId: theo.id, skill: "estudos", xp: 40 },
].map(({ childId, skill, xp }) => ({
  id: `pontos-iniciais-${childId}`,
  taskId: `tarefa-passada-${childId}`,
  childId,
  date: "2026-11-20",
  status: "feita",
  autonomy: "com_lembrete",
  helpRequested: false,
  stepIndex: 0,
  elapsedSeconds: 0,
  xp,
  approvalSeq: 1,
  title: "Tarefas anteriores",
  skill: skill as TaskOccurrence["skill"],
  pieces: 0,
}));

export const agendaDemo: SchoolEvent[] = [
  { id: "ev-prova", familyId: familiaSouza.id, childId: theo.id, kind: "prova", title: "Prova de Matemática", date: "2026-12-03" },
];
