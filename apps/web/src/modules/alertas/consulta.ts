import "server-only";
import { addDays, dailySummary, DomainError, listAlerts, toIsoDate, type AlertKind, type AlertSettings, type FamilyId } from "@taskbot/domain";
import type { NomeIcone } from "@taskbot/ui";
import type { Deps } from "@/infra/container";
import { hora } from "@/shared/textos";
import { horaDoResumo, linhasDoResumo, textoDoAlerta } from "./textos";

const RECENTES = 30;

export interface LinhaDoAlerta {
  id: string;
  tipo: AlertKind;
  icone: NomeIcone;
  titulo: string;
  detalhe?: string;
  novo: boolean;
  /** "17:58" hoje; antes, "20/12". */
  quando: string;
  em: string;
}

export interface Alertas {
  alertas: LinhaDoAlerta[];
  resumo: { titulo: string; enviado: string; linhas: string[] };
  configuracao: AlertSettings;
}

export async function carregarAlertas(deps: Deps, familyId: FamilyId): Promise<Alertas> {
  const [familia, criancas, todos] = await Promise.all([deps.families.findById(familyId), deps.children.listByFamily(familyId), listAlerts(deps, familyId)]);
  if (!familia) throw new DomainError("nao_encontrado", "Família não encontrada");
  const fuso = familia.timezone;
  const hoje = deps.clock.today(fuso);
  const agora = hora(deps.clock.now(), fuso);
  // O resumo sai no horário da família; antes dele, vale o de ontem
  const { settings, ...resumo } = await dailySummary(deps, familyId, hoje);
  const dia = agora >= settings.summaryTime ? "hoje" : "ontem";
  const doDia = dia === "hoje" ? resumo : await dailySummary(deps, familyId, addDays(hoje, -1));
  const nomes = new Map(criancas.map((c) => [c.id, c.name]));

  // Pedido de ajuda ainda não visto vai para o topo; o resto, do mais novo para o mais antigo
  const ordenados = [...todos.filter((a) => a.kind === "ajuda" && !a.readAt), ...todos.filter((a) => a.kind !== "ajuda" || a.readAt)];
  return {
    alertas: ordenados.slice(0, RECENTES).map((a) => {
      const dataDoAlerta = toIsoDate(a.createdAt, fuso);
      return {
        id: a.id,
        tipo: a.kind,
        ...textoDoAlerta(a, nomes),
        novo: !a.readAt,
        quando: dataDoAlerta === hoje ? hora(a.createdAt, fuso) : `${dataDoAlerta.slice(8, 10)}/${dataDoAlerta.slice(5, 7)}`,
        em: a.createdAt.toISOString(),
      };
    }),
    resumo: {
      titulo: `Resumo das ${horaDoResumo(settings.summaryTime)} · ${dia}`,
      enviado: `enviado às ${settings.summaryTime}`,
      linhas: linhasDoResumo(doDia, nomes, dia),
    },
    configuracao: settings,
  };
}
