import type { Metadata } from "next";
import { exigirResponsavel } from "@/infra/container";
import { lerPrevia, Previa } from "@/modules/preferencias";

export const metadata: Metadata = { title: "Prévia das preferências · TaskBot" };

/** Fora do layout da área dos pais: é o conteúdo do iframe "Como fica" e de "Ver como Lia vê". */
export default async function PreviaPage({ searchParams }: PageProps<"/preferencias/previa">) {
  await exigirResponsavel("/preferencias");
  return <Previa inicial={lerPrevia(await searchParams)} />;
}
