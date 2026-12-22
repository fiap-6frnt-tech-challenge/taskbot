import { addDays, toIsoDate, type ActivityEntry, type Autonomy } from "@taskbot/domain";
import type { Deps } from "@/infra/container";
import { diaDaSemana, DIAS_DA_SEMANA, hora, plural } from "@/shared/textos";

type Campos = Record<string, unknown>;

const texto = (valor: unknown) => (typeof valor === "string" && valor ? valor : undefined);
const numero = (valor: unknown) => (typeof valor === "number" ? valor : undefined);
const campos = (valor: unknown): Campos => (valor && typeof valor === "object" ? (valor as Campos) : {});
const pecas = (n: number) => `${n} ${plural(n, "peça", "peças")}`;
const diaCurto = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

const AUTONOMIA: Record<Autonomy, string> = { sozinho: "fez sozinho", com_lembrete: "com lembrete", com_ajuda: "com ajuda" };
const autonomia = (valor: unknown) => AUTONOMIA[valor as Autonomy] ?? "sem autonomia";

/** Nem todo registro guarda o título do que mudou: na aprovação e na edição, ele é buscado pelo id. */
async function assunto(deps: Deps, a: ActivityEntry): Promise<string | undefined> {
  const guardado = texto(a.data.titulo) ?? texto(a.data.tarefa) ?? texto(campos(a.data.depois).title) ?? texto(campos(a.data.antes).title);
  if (guardado || !a.entityId) return guardado;
  switch (a.entity) {
    case "task_completions":
      return (await deps.occurrences.findById(a.entityId))?.title;
    case "tasks":
      return (await deps.tasksV2.findById(a.entityId))?.title;
    case "rewards":
      return (await deps.rewards.findById(a.entityId))?.title;
    case "school_events":
      return (await deps.schoolEvents.findById(a.entityId))?.title;
    case "redemptions": {
      const pedido = await deps.redemptions.findById(a.entityId);
      return pedido ? (await deps.rewards.findById(pedido.rewardId))?.title : undefined;
    }
    default:
      return undefined;
  }
}

// Campos que a edição mostra como "antes → depois"; o banco grava snake_case e o adaptador em memória, camelCase
const minutos = (v: unknown) => (numero(v) !== undefined ? `${v} min` : undefined);
const CAMPOS_EDITADOS: Record<string, (v: unknown) => string | undefined> = {
  title: texto,
  time: (v) => texto(v)?.slice(0, 5) ?? (v === null ? "sem horário" : undefined),
  date: (v) => (texto(v) ? diaCurto(texto(v)!) : undefined),
  duration_minutes: minutos,
  durationMinutes: minutos,
  pieces: (v) => (numero(v) !== undefined ? pecas(numero(v)!) : undefined),
  cost: (v) => (numero(v) !== undefined ? pecas(numero(v)!) : undefined),
};

/** "20 min → 25 min": no máximo duas mudanças, para a linha não quebrar demais. */
export function antesEDepois(a: ActivityEntry): string | undefined {
  const antes = campos(a.data.antes);
  const depois = campos(a.data.depois);
  const partes = Object.keys(depois).flatMap((k) => {
    const formatar = CAMPOS_EDITADOS[k];
    const [de, para] = formatar ? [formatar(antes[k]), formatar(depois[k])] : [];
    return de && para && de !== para ? [`${de} → ${para}`] : [];
  });
  return partes.slice(0, 2).join(" · ") || undefined;
}

function mudancaDaCrianca(a: ActivityEntry, crianca: string): [acao: string, detalhe: string] {
  const depois = campos(a.data.depois);
  if ("interface_override" in depois && Object.keys(depois).length === 1) {
    const fixada = depois.interface_override;
    if (!fixada) return [`voltou a interface de ${crianca} para automática`, `Perfil de ${crianca} · pela idade`];
    return [`mudou a interface de ${crianca} para ${fixada === "atelie" ? "Ateliê" : "Laboratório"}`, `Perfil de ${crianca} · fixada`];
  }
  if ("preferences" in depois && Object.keys(depois).length === 1) return [`mudou as preferências de ${crianca}`, `Perfil de ${crianca} · preferências`];
  return [`editou o perfil de ${crianca}`, "Dados da criança e do robô"];
}

function descrever(a: ActivityEntry, titulo: string | undefined, crianca: string | undefined): [acao: string, detalhe: string] {
  const junto = (...partes: (string | undefined)[]) => partes.filter(Boolean).join(" · ");
  const alvo = junto(titulo, crianca);
  const editado = junto(titulo, crianca, antesEDepois(a));
  const nome = crianca ?? "uma criança";
  const email = texto(a.data.email) ?? "";
  const ganhou = numero(a.data.pecas) ? `+${pecas(numero(a.data.pecas)!)}` : undefined;
  const custo = numero(a.data.custo);
  switch (`${a.entity}.${a.action}`) {
    case "children.criar":
      return [`cadastrou ${nome}`, "Perfil novo"];
    case "children.editar":
      return mudancaDaCrianca(a, nome);
    case "children.trocar_pin":
      return [`definiu o PIN de ${nome}`, `Perfil de ${nome}`];
    case "children.excluir_perfil":
      return ["excluiu um perfil de criança", "Os dados foram apagados"];
    case "families.carregar_exemplo":
      return ["carregou a família de exemplo", "Lia e Theo, com duas semanas de rotina"];
    case "tasks.criar":
      return ["criou a tarefa", alvo];
    case "tasks.editar":
      return ["mudou a tarefa", editado];
    case "tasks.arquivar":
      return ["arquivou a tarefa", alvo];
    case "occurrence_exceptions.editar_so_hoje":
      return ["mudou a tarefa só hoje", editado];
    case "occurrence_exceptions.adiar":
      return ["adiou a tarefa", alvo];
    case "occurrence_exceptions.hoje_nao":
      return ["marcou “Hoje não”", alvo];
    case "occurrence_exceptions.restaurar":
      return ["trouxe a tarefa de volta", alvo];
    case "task_completions.aprovar":
      return [`aprovou a tarefa (${autonomia(a.data.autonomia)})`, junto(titulo, crianca, ganhou)];
    case "task_completions.desfazer":
      return ["desfez a aprovação", alvo];
    case "task_completions.corrigir_autonomia":
      return [`corrigiu a autonomia para “${autonomia(campos(a.data.depois).autonomia)}”`, alvo];
    case "task_completions.revisar":
      return ["pediu para revisar juntos", alvo];
    // O que a própria criança fez
    case "task_completions.terminar":
      return ["concluiu a tarefa", junto(titulo, a.data.confirmacao === "automatica" ? "confirmada sozinha" : "enviada para confirmação")];
    case "task_completions.escolher":
      return ["escolheu o que fazer", junto(titulo, "Eu escolho")];
    case "task_completions.pedir_ajuda":
      return ["pediu ajuda", junto(titulo, numero(a.data.etapa) !== undefined ? `etapa ${numero(a.data.etapa)! + 1}` : undefined)];
    case "children.pedir_ajuda":
      return ["pediu ajuda", "Fora de uma tarefa"];
    case "day_orders.reordenar":
      return ["mudou a ordem das tarefas", "Meu dia"];
    case "redemptions.pedir_troca":
      return [custo !== undefined ? `pediu uma troca de ${pecas(custo)}` : "pediu uma troca", titulo ?? ""];
    case "redemptions.cancelar_troca":
      return ["cancelou o pedido de troca", titulo ?? ""];
    case "rewards.criar":
      return ["criou a recompensa", alvo];
    case "rewards.editar":
      return [campos(a.data.depois).archived_at ? "tirou a recompensa da loja" : "mudou a recompensa", editado];
    case "redemptions.combinar_troca":
      return ["combinou a troca", alvo];
    case "redemptions.recusar_troca":
      return ["deixou a troca para depois", alvo];
    case "redemptions.mudar_dia_troca":
      return ["mudou o dia da troca", alvo];
    case "redemptions.realizar_troca":
      return ["realizou a troca", alvo];
    case "school_events.criar":
      return ["adicionou à agenda", alvo];
    case "school_events.editar":
      return ["mudou o compromisso", editado];
    case "school_events.apagar":
      return ["tirou da agenda", alvo];
    case "guardian_invites.convidar":
      return ["convidou um responsável", email];
    case "guardian_invites.revogar_convite":
      return ["cancelou o convite", email];
    case "guardian_invites.aceitar_convite":
      return ["entrou na família", "Aceitou o convite"];
    case "families.criar_familia":
      return ["criou a família", "Primeiro acesso"];
    case "families.editar":
      return [campos(a.data.depois).alert_settings ? "mudou os alertas da família" : "mudou os dados da família", "Família"];
    default:
      return ["fez uma mudança", alvo];
  }
}

/** "Qua, 16:20"; há 7 dias ou mais, com a data ("05/12, 16:20"). */
function quando(data: Date, hoje: string, fuso: string) {
  const dia = toIsoDate(data, fuso);
  const rotulo = dia > addDays(hoje, -7) ? DIAS_DA_SEMANA[diaDaSemana(dia)] : diaCurto(dia);
  return `${rotulo}, ${hora(data, fuso)}`;
}

export interface LinhaDoHistorico {
  id: string;
  quem: string;
  /** Id da criança quando foi ela quem fez; sem ele, foi um responsável. */
  criancaQueFez?: string;
  acao: string;
  detalhe: string;
  quando: string;
  /** Dia no fuso da família (AAAA-MM-DD) e hora, para agrupar por dia. */
  dia: string;
  hora: string;
  em: string;
}

export async function linhasDoHistorico(
  deps: Deps,
  atividades: ActivityEntry[],
  { responsaveis, criancas, hoje, fuso }: { responsaveis: Map<string, string>; criancas: Map<string, string>; hoje: string; fuso: string },
): Promise<LinhaDoHistorico[]> {
  return Promise.all(
    atividades.map(async (a) => {
      const [acao, detalhe] = descrever(a, await assunto(deps, a), a.childId ? criancas.get(a.childId) : undefined);
      const crianca = a.actorChildId;
      return {
        id: a.id,
        quem: crianca ? (criancas.get(crianca) ?? "A criança") : (a.guardianId && responsaveis.get(a.guardianId)) || "Um responsável",
        ...(crianca ? { criancaQueFez: crianca } : {}),
        acao,
        detalhe,
        quando: quando(a.createdAt, hoje, fuso),
        dia: toIsoDate(a.createdAt, fuso),
        hora: hora(a.createdAt, fuso),
        em: a.createdAt.toISOString(),
      };
    }),
  );
}
