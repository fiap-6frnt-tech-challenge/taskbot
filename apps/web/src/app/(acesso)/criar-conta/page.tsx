import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessao } from "@/infra/container";
import { codigoValido, enderecoDoConvite, TelaCriarConta } from "@/modules/acesso";

export const metadata: Metadata = { title: "Criar conta · TaskBot" };

export default async function CriarContaPage({ searchParams }: PageProps<"/criar-conta">) {
  const { convite } = await searchParams;
  const codigo = typeof convite === "string" && codigoValido(convite) ? convite : undefined;
  const sessao = await getSessao();
  if (!sessao.demo && sessao.conta && codigo) redirect(enderecoDoConvite(codigo));
  if (!sessao.demo && sessao.responsavel) redirect("/painel");
  if (!sessao.demo && sessao.conta) redirect("/criar-familia");
  return <TelaCriarConta demo={sessao.demo} convite={codigo} />;
}
