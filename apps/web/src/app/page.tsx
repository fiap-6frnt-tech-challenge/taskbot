import { emModoDemonstracao } from "@/infra/container";
import { TelaInicial } from "@/modules/acesso";

export default function Home() {
  return <TelaInicial demo={emModoDemonstracao()} />;
}
