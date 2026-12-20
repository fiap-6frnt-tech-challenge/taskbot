import "server-only";
import { addDays, getBalance, getStatement, weekStartOf, type Balance, type FamilyId, type RedemptionStatus, type RobotColor } from "@taskbot/domain";
import type { Deps } from "@/infra/container";
import type { Periodo } from "./textos";

export interface CriancaDasTrocas {
  id: string;
  nome: string;
  cor: RobotColor;
  saldo: Balance;
}

export interface Pedido {
  id: string;
  crianca: CriancaDasTrocas;
  titulo: string;
  icone: string;
  custo: number;
  selo: boolean;
  status: RedemptionStatus;
  pedidoEm: Date;
  /** Dia combinado (AAAA-MM-DD). */
  dia?: string;
  /** Quem decidiu (responsável) ou cancelou (a criança), e quando. */
  decisao?: { por: string; em: Date };
  realizadoEm?: Date;
}

export interface LinhaDoExtrato {
  chave: string;
  quando: Date;
  titulo: string;
  detalhe: string;
  valor: number;
  saldo: number;
  /** Só na reserva: o disponível depois dela. */
  disponivel?: number;
}

export interface Trocas {
  fuso: string;
  hoje: string;
  periodo: Periodo;
  criancas: CriancaDasTrocas[];
  /** A criança do extrato. */
  crianca: CriancaDasTrocas;
  pedidos: Pedido[];
  extrato: LinhaDoExtrato[];
}

function intervalo(periodo: Periodo, hoje: string) {
  if (periodo === "30dias") return { from: addDays(hoje, -29), to: hoje };
  const segunda = weekStartOf(hoje);
  return periodo === "semana" ? { from: segunda, to: hoje } : { from: addDays(segunda, -7), to: addDays(segunda, -1) };
}

/** Pedidos da família (aguardando e combinados primeiro) e o extrato de uma criança no período. */
export async function carregarTrocas(deps: Deps, familyId: FamilyId, escolha: { crianca?: string; periodo: Periodo }): Promise<Trocas | null> {
  const [familia, filhos, responsaveis, experiencias] = await Promise.all([
    deps.families.findById(familyId),
    deps.children.listByFamily(familyId),
    deps.guardians.listByFamily(familyId),
    deps.rewards.listByFamily(familyId),
  ]);
  const alvo = filhos.find((c) => c.id === escolha.crianca) ?? filhos[0];
  if (!familia || !alvo) return null;
  const fuso = familia.timezone;
  const hoje = deps.clock.today(fuso);

  const criancas = await Promise.all(
    filhos.map(async (c): Promise<CriancaDasTrocas> => ({ id: c.id, nome: c.name, cor: c.robotColor, saldo: await getBalance(deps, { childId: c.id }) })),
  );
  const crianca = criancas.find((c) => c.id === alvo.id)!;
  const nomes = new Map<string, string>([...responsaveis.map((g) => [g.id, g.name] as const), ...filhos.map((c) => [c.id, c.name] as const)]);
  const experiencia = new Map(experiencias.map((e) => [e.id, e]));

  const pedidosPorCrianca = await Promise.all(criancas.map(async (c) => ({ c, lista: await deps.redemptions.listByChild(c.id) })));
  const ordem: Record<RedemptionStatus, number> = { aguardando: 0, combinada: 1, realizada: 2, recusada: 2, cancelada: 2 };
  const pedidos = pedidosPorCrianca
    .flatMap(({ c, lista }) =>
      lista.map((r): Pedido => {
        const e = experiencia.get(r.rewardId);
        const por = r.decidedBy ?? (r.cancelledAt ? r.childId : undefined);
        const em = r.decidedAt ?? r.cancelledAt;
        return {
          id: r.id,
          crianca: c,
          titulo: e?.title ?? "Experiência",
          icone: e?.icon ?? "estrela",
          custo: r.cost,
          selo: e?.familySeal ?? false,
          status: r.status,
          pedidoEm: r.requestedAt,
          ...(r.scheduledFor ? { dia: r.scheduledFor } : {}),
          ...(por && em ? { decisao: { por: nomes.get(por) ?? "Um responsável", em } } : {}),
          ...(r.completedAt ? { realizadoEm: r.completedAt } : {}),
        };
      }),
    )
    .sort((a, b) => ordem[a.status] - ordem[b.status] || b.pedidoEm.getTime() - a.pedidoEm.getTime());

  const [linhas, ocorrencias, tarefas] = await Promise.all([
    getStatement(deps, { childId: crianca.id, ...intervalo(escolha.periodo, hoje), timezone: fuso }),
    deps.occurrences.listByChild(crianca.id),
    deps.tasksV2.listByChild(crianca.id),
  ]);
  const tituloDaTarefa = new Map(tarefas.map((t) => [t.id, t.title]));
  const tarefaDa = new Map(ocorrencias.map((o) => [o.id, tituloDaTarefa.get(o.taskId) ?? "Tarefa"]));
  const pedido = new Map(pedidos.map((p) => [p.id, p]));
  const ehBonus = (refId: string) => refId.startsWith(`${crianca.id}:`);

  let reservado = 0;
  const extrato = linhas.map((l, i): LinhaDoExtrato => {
    const quem = l.by ? nomes.get(l.by) : undefined;
    const base = { chave: `${l.kind}:${l.refId}:${i}`, quando: l.at, valor: l.amount, saldo: l.balanceAfter };
    switch (l.kind) {
      case "tarefa":
        return { ...base, titulo: tarefaDa.get(l.refId) ?? "Tarefa", detalhe: quem ? `confirmada por ${quem}` : "automática" };
      case "bonus":
        return { ...base, titulo: "Bônus de constância · 5 dias", detalhe: "TaskBot" };
      case "estorno": {
        const titulo = ehBonus(l.refId) ? "Bônus de constância" : (tarefaDa.get(l.refId) ?? "Tarefa");
        return { ...base, titulo: `Estorno: ${titulo}`, detalhe: quem ? `desfeita por ${quem}` : "TaskBot" };
      }
      case "troca": {
        const p = pedido.get(l.refId);
        return { ...base, titulo: `Troca: ${p?.titulo ?? "Experiência"}`, detalhe: p?.status === "realizada" ? "realizada" : "combinada" };
      }
      case "reserva":
        reservado += -l.amount;
        return { ...base, titulo: `Reserva: ${pedido.get(l.refId)?.titulo ?? "Experiência"}`, detalhe: "aguardando", disponivel: l.balanceAfter - reservado };
    }
  });

  return { fuso, hoje, periodo: escolha.periodo, criancas, crianca, pedidos, extrato: extrato.reverse() };
}

/** Pedidos aguardando da família, para o contador de Trocas no menu. */
export async function contarPedidosAguardando(deps: Deps, familyId: FamilyId) {
  const filhos = await deps.children.listByFamily(familyId);
  const listas = await Promise.all(filhos.map((c) => deps.redemptions.listByChild(c.id)));
  return listas.flat().filter((r) => r.status === "aguardando").length;
}
