import { getMyDay } from "@taskbot/domain";
import { DEMO_CHILD_ID, getSessao } from "@/infra/container";
import { MeuDia } from "@/modules/meu-dia";

export const dynamic = "force-dynamic";

export default async function MeuDiaPage() {
  // Área da criança na web continua no modo demonstração até o S3-08
  const { deps } = await getSessao();
  const dia = await getMyDay(deps, { childId: DEMO_CHILD_ID });
  return <MeuDia dia={dia} />;
}
