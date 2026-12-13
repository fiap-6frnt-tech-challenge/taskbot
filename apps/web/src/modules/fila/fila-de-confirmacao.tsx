import type { ReactNode } from "react";
import type { ConfirmationQueue } from "@taskbot/domain";
import { Fila } from "./fila";
import { visaoDaFila } from "./textos";

export function FilaDeConfirmacao({ fila, agora, tempoReal }: { fila: ConfirmationQueue; agora: Date; tempoReal?: ReactNode }) {
  return (
    <>
      {tempoReal}
      <Fila {...visaoDaFila(fila, agora)} />
    </>
  );
}
