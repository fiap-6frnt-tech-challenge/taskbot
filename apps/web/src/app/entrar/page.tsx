import { TelaEntrar } from "@/modules/acesso";

export default async function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  const { voltar } = await searchParams;
  return <TelaEntrar voltar={typeof voltar === "string" ? voltar : undefined} />;
}
