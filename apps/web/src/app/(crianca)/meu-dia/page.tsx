import type { Metadata } from "next";
import { getBalance, getMyDay, getRobotPanel, type DayPeriod } from "@taskbot/domain";
import { exigirCrianca } from "@/infra/crianca";
import { MeuDia } from "@/modules/meu-dia";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Meu dia · TaskBot" };

export default async function MeuDiaPage() {
  const { deps, childId } = await exigirCrianca();
  const dia = await getMyDay(deps, { childId });
  const [saldo, robo, familia] = await Promise.all([
    getBalance(deps, { childId }),
    getRobotPanel(deps, { childId, familyId: dia.child.familyId }).catch(() => null),
    deps.families.findById(dia.child.familyId),
  ]);
  const dominios = robo?.pieces.flatMap((p) => (p.mastery ? [p.mastery] : [])) ?? [];
  const total = dominios.reduce((soma, p) => soma + p.total, 0);
  const propria = total ? `${Math.round((dominios.reduce((soma, p) => soma + p.own, 0) / total) * 100)}%` : "—";
  const hora = Number(new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", hourCycle: "h23", timeZone: familia?.timezone }).format(new Date()));
  const agora: DayPeriod = hora < 12 ? "manha" : hora < 18 ? "tarde" : "noite";
  return <MeuDia dia={dia} saldo={saldo.available} propria={propria} agora={agora} />;
}
