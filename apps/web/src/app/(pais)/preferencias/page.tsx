import type { Metadata } from "next";
import { DEFAULT_GUARDIAN_PREFERENCES, DEFAULT_PREFERENCES, resolveInterfaceMode } from "@taskbot/domain";
import { exigirResponsavel } from "@/infra/container";
import { Preferencias, type PerfilDePreferencias } from "@/modules/preferencias";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preferências · TaskBot" };

export default async function PreferenciasPage({ searchParams }: PageProps<"/preferencias">) {
  const { deps, responsavel } = await exigirResponsavel("/preferencias");
  const [criancas, eu] = await Promise.all([deps.children.listByFamily(responsavel.familyId), deps.guardians.findById(responsavel.id)]);
  const hoje = new Date();
  const perfis: PerfilDePreferencias[] = [
    ...criancas.map((c) => ({
      id: c.id,
      nome: c.name,
      crianca: { cor: c.robotColor, modo: resolveInterfaceMode({ ...c, interfaceOverride: undefined }, hoje), interface: c.interfaceOverride ?? ("automatica" as const) },
      preferencias: c.preferences,
    })),
    // Os campos só da criança ficam no padrão e não aparecem na tela
    { id: "responsaveis", nome: responsavel.nome, preferencias: { ...DEFAULT_PREFERENCES, ...DEFAULT_GUARDIAN_PREFERENCES, ...eu?.preferences } },
  ];
  const { perfil } = await searchParams;
  const atual = perfis.find((p) => p.id === perfil) ?? perfis[0]!;
  return <Preferencias perfis={perfis} atual={atual} responsavel={responsavel.nome} />;
}
