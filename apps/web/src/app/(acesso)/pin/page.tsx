import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { perfisDoAparelho } from "@/infra/crianca";
import { TelaPin } from "@/modules/acesso";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "PIN · TaskBot" };

export default async function PinPage({ searchParams }: PageProps<"/pin">) {
  const { crianca } = await searchParams;
  const perfil = (await perfisDoAparelho()).find((p) => p.id === crianca);
  if (!perfil) redirect("/quem-vai-usar");
  return <TelaPin perfil={perfil} />;
}
