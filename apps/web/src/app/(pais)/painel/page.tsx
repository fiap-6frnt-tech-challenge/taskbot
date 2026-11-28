import { getWeekBoard } from "@taskbot/domain";
import { container, DEMO_FAMILY_ID } from "@/infra/container";
import { PainelSemana } from "@/modules/pais/painel-semana";

export const dynamic = "force-dynamic";

export default async function PainelPage() {
  const semana = await getWeekBoard(container.deps, { familyId: DEMO_FAMILY_ID });
  return <PainelSemana semana={semana} />;
}
