import { DEFAULT_PREFERENCES, type Child, type Guardian, type Reward, type SchoolEvent, type Task } from "../entities";

/** Família de demonstração usada no vídeo: Lia (Ateliê) e Theo (Laboratório). */
export const familiaSouza = { id: "fam-souza", name: "Família Souza", timezone: "America/Sao_Paulo" };

export const responsaveis: Guardian[] = [
  { id: "resp-ana", familyId: familiaSouza.id, name: "Ana", email: "ana@example.com" },
  { id: "resp-caio", familyId: familiaSouza.id, name: "Caio", email: "caio@example.com" },
];

const zeroXp = { estudos: 0, organizacao: 0, autocuidado: 0, casa: 0 };

export const lia: Child = {
  id: "crianca-lia",
  familyId: familiaSouza.id,
  name: "Lia",
  birthDate: new Date(2018, 3, 12),
  preferences: DEFAULT_PREFERENCES,
  pieces: 12,
  skillXp: { ...zeroXp, organizacao: 27 },
};

export const theo: Child = {
  id: "crianca-theo",
  familyId: familiaSouza.id,
  name: "Theo",
  birthDate: new Date(2013, 8, 2),
  preferences: DEFAULT_PREFERENCES,
  pieces: 30,
  skillXp: { ...zeroXp, estudos: 40 },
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
  { id: "rec-filme", familyId: familiaSouza.id, title: "Escolher o filme da sexta", icon: "pipoca", cost: 10, active: true },
];

export const agendaDemo: SchoolEvent[] = [
  { id: "ev-prova", familyId: familiaSouza.id, childId: theo.id, kind: "prova", title: "Prova de Matemática", date: "2026-12-03" },
];
