import { addDays, toIsoDate, type ApprovedItem, type Autonomy, type AwaitingItem, type ConfirmationQueue } from "@taskbot/domain";
import type { NomeIcone } from "@taskbot/ui";
import { AUTONOMIAS, textoDePecas } from "@taskbot/ui/rotina";
import { HABILIDADES, hora, horaCurta, iconeOuPadrao, PECAS } from "@/shared/textos";

export interface ItemDaFila {
  id: string;
  titulo: string;
  crianca: string;
  icone: NomeIcone;
  detalhe: string;
  autonomia: Autonomy;
  pediuAjuda: boolean;
  podeRevisar: boolean;
}

export interface ItemAprovado {
  id: string;
  titulo: string;
  crianca: string;
  icone: NomeIcone;
  detalhe: string;
  desfazerAte?: string;
}

export interface VisaoDaFila {
  aguardando: ItemDaFila[];
  aprovadas: ItemAprovado[];
  fuso: string;
  /** Em ms: quando o próximo "Desfazer" vence. */
  proximoPrazo?: number;
}

function enviada(quando: Date, hoje: string, fuso: string) {
  const dia = toIsoDate(quando, fuso);
  if (dia === hoje) return `Enviada às ${hora(quando, fuso)}`;
  if (dia === addDays(hoje, -1)) return `Enviada ontem às ${hora(quando, fuso)}`;
  return `Enviada em ${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}

function aguardando({ occurrence: o, ...item }: AwaitingItem, hoje: string, fuso: string): ItemDaFila {
  return {
    id: o.id,
    titulo: item.title,
    crianca: item.childName,
    icone: iconeOuPadrao(item.icon),
    detalhe: [o.submittedAt && enviada(o.submittedAt, hoje, fuso), textoDePecas(o.pieces), `${HABILIDADES[o.skill]} (${PECAS[o.skill]})`].filter(Boolean).join(" · "),
    autonomia: item.autonomy,
    pediuAjuda: o.helpRequested,
    podeRevisar: item.canReview,
  };
}

function aprovada({ occurrence: o, ...item }: ApprovedItem, agora: Date, fuso: string): ItemAprovado {
  const quando = o.approvedAt ? ` às ${horaCurta(o.approvedAt, fuso)}` : "";
  return {
    id: o.id,
    titulo: item.title,
    crianca: item.childName,
    icone: iconeOuPadrao(item.icon),
    detalhe: [`Aprovada por ${item.approverName}${quando}`, AUTONOMIAS.find((a) => a.valor === o.autonomy)?.rotulo].filter(Boolean).join(" · "),
    ...(item.undoUntil > agora ? { desfazerAte: horaCurta(item.undoUntil, fuso) } : {}),
  };
}

export function visaoDaFila(fila: ConfirmationQueue, agora: Date): VisaoDaFila {
  const prazos = fila.approvedToday.map((i) => i.undoUntil.getTime() - agora.getTime()).filter((ms) => ms > 0);
  return {
    aguardando: fila.awaiting.map((i) => aguardando(i, fila.today, fila.timezone)),
    aprovadas: fila.approvedToday.map((i) => aprovada(i, agora, fila.timezone)),
    fuso: fila.timezone,
    ...(prazos.length > 0 ? { proximoPrazo: Math.min(...prazos) } : {}),
  };
}
