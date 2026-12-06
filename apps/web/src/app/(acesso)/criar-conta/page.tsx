import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessao } from "@/infra/container";
import { TelaCriarConta } from "@/modules/acesso";

export const metadata: Metadata = { title: "Criar conta · TaskBot" };

export default async function CriarContaPage() {
  const sessao = await getSessao();
  if (!sessao.demo && sessao.responsavel) redirect("/painel");
  if (!sessao.demo && sessao.conta) redirect("/criar-familia");
  return <TelaCriarConta demo={sessao.demo} />;
}
