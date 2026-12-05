import { redirect } from "next/navigation";
import { getWeekBoard } from "@taskbot/domain";
import { getSessao } from "@/infra/container";
import { PainelSemana } from "@/modules/painel";

export const dynamic = "force-dynamic";

export default async function PainelPage() {
  const { deps, responsavel } = await getSessao();
  // O proxy já redireciona; a página confere de novo porque o proxy não é a única defesa
  if (!responsavel) redirect("/entrar?voltar=/painel");
  const semana = await getWeekBoard(deps, { familyId: responsavel.familyId });
  return (
    <>
      <p className="pagina" data-responsavel={responsavel.id}>
        Olá, {responsavel.nome}
      </p>
      <PainelSemana semana={semana} />
    </>
  );
}
