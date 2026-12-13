"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { AreaDeAvisos, Aviso, type TipoAviso } from "@taskbot/ui";

interface Item {
  id: number;
  tipo: TipoAviso;
  texto: string;
}

export type Avisar = (texto: string, tipo?: TipoAviso) => void;

function AvisoDaLista({ item, fechar }: { item: Item; fechar: (id: number) => void }) {
  const onFechar = useCallback(() => fechar(item.id), [item.id, fechar]);
  return (
    <Aviso tipo={item.tipo} onFechar={onFechar}>
      {item.texto}
    </Aviso>
  );
}

export function useAvisos(): [avisar: Avisar, area: ReactNode] {
  const [itens, setItens] = useState<Item[]>([]);
  const ultimo = useRef(0);
  const fechar = useCallback((id: number) => setItens((atuais) => atuais.filter((i) => i.id !== id)), []);
  const avisar = useCallback<Avisar>((texto, tipo = "sucesso") => {
    const id = ++ultimo.current;
    setItens((atuais) => [...atuais.slice(-2), { id, tipo, texto }]);
  }, []);
  return [
    avisar,
    <AreaDeAvisos key="avisos">
      {itens.map((item) => (
        <AvisoDaLista key={item.id} item={item} fechar={fechar} />
      ))}
    </AreaDeAvisos>,
  ];
}
