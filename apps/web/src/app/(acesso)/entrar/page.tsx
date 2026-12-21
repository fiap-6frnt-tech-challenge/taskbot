import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessao } from "@/infra/container";
import { codigoNoEndereco, destinoSeguro, TelaEntrar } from "@/modules/acesso";

export const metadata: Metadata = { title: "Entrar · TaskBot" };

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const { voltar, excluida } = await searchParams;
  const sessao = await getSessao();
  // Quem já entrou segue em frente. No modo demonstração a tela fica aberta para ser vista
  if (!sessao.demo && sessao.responsavel) redirect(destinoSeguro(voltar));
  if (!sessao.demo && sessao.conta) redirect(codigoNoEndereco(voltar) ? destinoSeguro(voltar) : "/criar-familia");
  return <TelaEntrar voltar={typeof voltar === "string" ? voltar : undefined} demo={sessao.demo} excluida={excluida === "1"} />;
}
