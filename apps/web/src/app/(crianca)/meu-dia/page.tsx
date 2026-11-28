import { getMyDay } from "@taskbot/domain";
import { container, DEMO_CHILD_ID } from "@/infra/container";
import { MeuDia } from "@/modules/crianca/meu-dia";

export const dynamic = "force-dynamic";

export default async function MeuDiaPage() {
  const dia = await getMyDay(container.deps, { childId: DEMO_CHILD_ID });
  return <MeuDia dia={dia} />;
}
