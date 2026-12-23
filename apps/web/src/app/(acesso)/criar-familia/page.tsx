import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getFamilyOverview } from "@taskbot/domain";
import { getSessao } from "@/infra/container";
import { FamiliaPronta, hojeParaCadastro, TelaCriarFamilia } from "@/modules/acesso";

export const metadata: Metadata = { title: "Criar família · TaskBot" };

export default async function CriarFamiliaPage({ searchParams }: PageProps<"/criar-familia">) {
  const { pronto } = await searchParams;
  const sessao = await getSessao();
  // O proxy já barra quem não entrou; a página confere de novo
  if (!sessao.conta) redirect("/entrar?voltar=/criar-familia");
  if (sessao.responsavel && (pronto === "1" || pronto === "parcial" || pronto === "exemplo")) {
    return <FamiliaPronta familia={await getFamilyOverview(sessao.deps, { guardianId: sessao.responsavel.id })} parcial={pronto === "parcial"} exemplo={pronto === "exemplo"} />;
  }
  if (!sessao.demo && sessao.responsavel) redirect("/painel");
  return <TelaCriarFamilia pedirNome={!sessao.conta.nome} demo={sessao.demo} hoje={hojeParaCadastro()} />;
}
