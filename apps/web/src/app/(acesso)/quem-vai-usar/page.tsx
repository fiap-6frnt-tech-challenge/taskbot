import type { Metadata } from "next";
import { perfisDoAparelho } from "@/infra/crianca";
import { SemPerfis, TelaQuemVaiUsar } from "@/modules/acesso";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Quem vai usar? · TaskBot" };

export default async function QuemVaiUsarPage() {
  const perfis = await perfisDoAparelho();
  return perfis.length ? <TelaQuemVaiUsar perfis={perfis} /> : <SemPerfis />;
}
