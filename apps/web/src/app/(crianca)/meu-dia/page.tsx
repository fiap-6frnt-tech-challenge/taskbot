import type { Metadata } from "next";
import { getMyDay } from "@taskbot/domain";
import { DEMO_CHILD_ID, getDeps } from "@/infra/container";
import { MeuDia } from "@/modules/meu-dia";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Meu dia · TaskBot" };

export default async function MeuDiaPage() {
  // A criança ainda não entra na web: a Lia de demonstração fica até o S3-08
  const dia = await getMyDay(await getDeps(), { childId: DEMO_CHILD_ID });
  return <MeuDia dia={dia} />;
}
