import type { Metadata } from "next";
import { exigirResponsavel } from "@/infra/container";
import { Recompensas } from "@/modules/recompensas";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Recompensas · TaskBot" };

export default async function RecompensasPage() {
  const { deps, responsavel } = await exigirResponsavel("/recompensas");
  const [experiencias, criancas] = await Promise.all([
    deps.rewards.listByFamily(responsavel.familyId),
    deps.children.listByFamily(responsavel.familyId),
  ]);
  return (
    <Recompensas
      experiencias={experiencias.filter((e) => !e.archivedAt).sort((a, b) => a.cost - b.cost || a.title.localeCompare(b.title, "pt-BR"))}
      criancas={criancas.map((c) => c.name)}
    />
  );
}
