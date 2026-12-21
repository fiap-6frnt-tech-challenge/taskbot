import type { Alert, AlertMode, AlertPreferenceKind, DailySummary } from "@taskbot/domain";
import type { NomeIcone } from "@taskbot/ui";
import { plural } from "@/shared/textos";

const texto = (valor: unknown) => (typeof valor === "string" && valor ? valor : undefined);
const numero = (valor: unknown) => (typeof valor === "number" ? valor : undefined);

export interface TextoDoAlerta {
  icone: NomeIcone;
  titulo: string;
  detalhe?: string;
}

/** Os textos da aba Alertas do app (apps/mobile/src/modules/alertas/textos.ts); aqui, o alerta visto fica no passado. */
export function textoDoAlerta(alerta: Alert, nomes: Map<string, string>): TextoDoAlerta {
  const nome = (alerta.childId && nomes.get(alerta.childId)) || "A criança";
  const { data } = alerta;
  const titulo = texto(data.titulo);
  switch (alerta.kind) {
    case "ajuda": {
      const etapa = numero(data.etapa);
      const etapas = numero(data.etapas);
      return {
        icone: "ajuda",
        titulo: titulo ? `${nome} pediu ajuda em "${titulo}"` : `${nome} pediu ajuda`,
        detalhe: etapa !== undefined && etapas ? `Etapa ${Math.min(etapa + 1, etapas)} de ${etapas}` : titulo ? undefined : "Fora de uma tarefa",
      };
    }
    // Visto, o alerta vira passado: a pendência pode já ter sido resolvida
    case "aguardando":
      return {
        icone: "check",
        titulo: alerta.readAt ? `${nome} enviou ${titulo ? `"${titulo}"` : "uma tarefa"} para confirmação` : titulo ? `${titulo} aguarda confirmação` : "Uma tarefa aguarda confirmação",
        detalhe: alerta.readAt ? undefined : nome,
      };
    case "troca": {
      const custo = numero(data.custo);
      return {
        icone: "presente",
        titulo: titulo ? `${nome} pediu uma troca: ${titulo}` : `${nome} pediu uma troca`,
        detalhe: [custo !== undefined ? `${custo} ${plural(custo, "peça", "peças")}` : null, alerta.readAt ? null : "aguardando você"].filter(Boolean).join(" · "),
      };
    }
    case "agenda": {
      const horario = texto(data.horario)?.slice(0, 5);
      return {
        icone: "escola",
        titulo: titulo ? `${titulo} amanhã` : "Compromisso da escola amanhã",
        detalhe: [`Agenda escolar · ${nome}`, horario].filter(Boolean).join(" · "),
      };
    }
  }
}

/** Linhas do resumo; `dia` é "hoje" ou "ontem" (antes do horário do resumo, vale o de ontem). */
export function linhasDoResumo(resumo: DailySummary, nomes: Map<string, string>, dia: "hoje" | "ontem"): string[] {
  const { completed, awaiting, redemptions, help } = resumo;
  const pendencias = [
    awaiting ? `${awaiting} ${plural(awaiting, "tarefa aguarda", "tarefas aguardam")} confirmação` : null,
    redemptions ? `${redemptions} ${plural(redemptions, "pedido de troca aguarda", "pedidos de troca aguardam")} você` : null,
  ].filter(Boolean);
  const seguinte = dia === "hoje" ? "Amanhã" : "Hoje";
  return [
    completed ? `${completed} ${plural(completed, "tarefa feita", "tarefas feitas")} ${dia}.` : `Nenhuma tarefa feita ${dia}.`,
    pendencias.length ? `${pendencias.join(" e ")}.` : "Nada esperando você agora.",
    ...(help ? [`${help} ${plural(help, "pedido", "pedidos")} de ajuda ${dia}.`] : []),
    ...resumo.tomorrowEvents.map((e) => `${seguinte}: ${e.title}${nomes.has(e.childId) ? ` de ${nomes.get(e.childId)}` : ""}${e.time ? ` (${e.time.slice(0, 5)})` : ""}.`),
  ];
}

/** "18h" ou "18h30". */
export const horaDoResumo = (hhmm: string) => hhmm.replace(/^0?(\d+):(\d+)$/, (_, h: string, m: string) => (m === "00" ? `${h}h` : `${h}h${m}`));

export const MODOS: { valor: AlertMode; rotulo: string }[] = [
  { valor: "na_hora", rotulo: "Na hora" },
  { valor: "com_som", rotulo: "Com som" },
  { valor: "so_resumo", rotulo: "Só no resumo" },
];

/** Tipos de "O que avisar", na ordem do Figma. O pedido de ajuda sempre chega: não tem "Só no resumo". */
export const TIPOS_DE_ALERTA: { chave: AlertPreferenceKind; rotulo: string; descricao: string }[] = [
  { chave: "ajuda", rotulo: "Pedido de ajuda", descricao: "Quando a criança toca em Ajuda" },
  { chave: "aguardando", rotulo: "Tarefa para confirmar", descricao: "Tarefas que esperam você" },
  { chave: "troca", rotulo: "Pedido de troca", descricao: "Pedidos da loja de trocas" },
  { chave: "atrasada", rotulo: "Tarefa atrasada", descricao: "Quando passa do horário" },
  { chave: "resumo", rotulo: "Resumo diário", descricao: "Todo dia no horário escolhido" },
  { chave: "agenda", rotulo: "Agenda escolar", descricao: "Na véspera de provas e entregas" },
];

export const HORARIOS_DO_RESUMO = Array.from({ length: 16 }, (_, i) => `${String(i + 7).padStart(2, "0")}:00`);
