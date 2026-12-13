import type { Metadata } from "next";
import { listUpcomingSchoolEvents } from "@taskbot/domain";
import { exigirResponsavel } from "@/infra/container";
import { Agenda } from "@/modules/agenda";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Agenda escolar · TaskBot" };

export default async function AgendaPage() {
  const { deps, responsavel } = await exigirResponsavel("/agenda");
  const [{ today, events }, criancas] = await Promise.all([
    listUpcomingSchoolEvents(deps, { guardianId: responsavel.id }),
    deps.children.listByFamily(responsavel.familyId),
  ]);
  return <Agenda eventos={events} criancas={criancas.map((c) => ({ id: c.id, nome: c.name }))} hoje={today} />;
}
