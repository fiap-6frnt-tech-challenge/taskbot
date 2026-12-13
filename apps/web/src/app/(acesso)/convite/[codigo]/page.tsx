import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessao } from "@/infra/container";
import { codigoValido, ehMotivo, TelaConvite } from "@/modules/acesso";

export const metadata: Metadata = { title: "Convite · TaskBot" };

export default async function ConvitePage({ params, searchParams }: PageProps<"/convite/[codigo]">) {
  const [{ codigo }, { motivo }] = await Promise.all([params, searchParams]);
  const { conta, responsavel, deps } = await getSessao();
  const dados = conta ? { nome: conta.nome, email: conta.email, temFamilia: responsavel !== null } : undefined;
  if (!codigoValido(codigo)) return <TelaConvite codigo={codigo} conta={dados} motivo="nao_encontrado" />;
  if (!dados) redirect(`/criar-conta?convite=${codigo}`);
  if (responsavel) {
    const daFamilia = await deps.invites.list(responsavel.familyId);
    const usado = daFamilia.some((c) => c.code === codigo.toUpperCase() && c.acceptedAt);
    return <TelaConvite codigo={codigo} conta={dados} motivo={usado ? "usado" : "ja_tem_familia"} />;
  }
  return <TelaConvite codigo={codigo} conta={dados} motivo={ehMotivo(motivo) ? motivo : undefined} />;
}
