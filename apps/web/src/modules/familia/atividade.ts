import { addDays, toIsoDate, type ActivityEntry, type Autonomy } from "@taskbot/domain";
import type { Deps } from "@/infra/container";
import { diaDaSemana, DIAS_DA_SEMANA, hora } from "@/shared/textos";

type Campos = Record<string, unknown>;

const texto = (valor: unknown) => (typeof valor === "string" ? valor : undefined);
const campos = (valor: unknown): Campos => (valor && typeof valor === "object" ? (valor as Campos) : {});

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
  const alvo = [titulo, crianca].filter(Boolean).join(" · ");
  const nome = crianca ?? "uma criança";
  const email = texto(a.data.email) ?? "";
  switch (`${a.entity}.${a.action}`) {
    case "children.criar":
      return [`cadastrou ${nome}`, "Perfil novo"];
    case "children.editar":
      return mudancaDaCrianca(a, nome);
    case "children.trocar_pin":
      return [`definiu o PIN de ${nome}`, `Perfil de ${nome}`];
    case "tasks.criar":
      return ["criou a tarefa", alvo];
    case "tasks.editar":
      return ["mudou a tarefa", alvo];
    case "tasks.arquivar":
      return ["arquivou a tarefa", alvo];
    case "occurrence_exceptions.editar_so_hoje":
      return ["mudou a tarefa só hoje", alvo];
    case "occurrence_exceptions.adiar":
      return ["adiou a tarefa", alvo];
    case "occurrence_exceptions.hoje_nao":
      return ["marcou “Hoje não”", alvo];
    case "occurrence_exceptions.restaurar":
      return ["trouxe a tarefa de volta", alvo];
    case "task_completions.aprovar":
      return [`aprovou (${autonomia(a.data.autonomia)})`, alvo];
    case "task_completions.desfazer":
      return ["desfez a aprovação", alvo];
    case "task_completions.corrigir_autonomia":
      return [`corrigiu a autonomia para “${autonomia(campos(a.data.depois).autonomia)}”`, alvo];
    case "task_completions.revisar":
      return ["pediu para revisar juntos", alvo];
    case "rewards.criar":
      return ["criou a recompensa", alvo];
    case "rewards.editar":
      return [campos(a.data.depois).archived_at ? "tirou a recompensa da loja" : "mudou a recompensa", alvo];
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
      return ["mudou o compromisso", alvo];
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
      return ["mudou os dados da família", "Família"];
    default:
      return ["fez uma mudança", alvo];
  }
}

/** "Qua, 16:20"; há 7 dias ou mais, com a data ("05/12, 16:20"). */
function quando(data: Date, hoje: string, fuso: string) {
  const dia = toIsoDate(data, fuso);
  const rotulo = dia > addDays(hoje, -7) ? DIAS_DA_SEMANA[diaDaSemana(dia)] : `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
  return `${rotulo}, ${hora(data, fuso)}`;
}

export interface LinhaDoHistorico {
  id: string;
  quem: string;
  acao: string;
  detalhe: string;
  quando: string;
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
      return {
        id: a.id,
        quem: (a.guardianId && responsaveis.get(a.guardianId)) || "Um responsável",
        acao,
        detalhe,
        quando: quando(a.createdAt, hoje, fuso),
        em: a.createdAt.toISOString(),
      };
    }),
  );
}
