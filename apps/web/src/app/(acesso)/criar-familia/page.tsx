import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessao } from "@/infra/container";
import { TelaCriarFamilia } from "@/modules/acesso";

export const metadata: Metadata = { title: "Criar família · TaskBot" };

export default async function CriarFamiliaPage() {
  const sessao = await getSessao();
  // O proxy já barra quem não entrou; a página confere de novo
  if (!sessao.conta) redirect("/entrar?voltar=/criar-familia");
  if (!sessao.demo && sessao.responsavel) redirect("/painel");
  return <TelaCriarFamilia pedirNome={!sessao.conta.nome} demo={sessao.demo} />;
}
