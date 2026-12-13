"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { subscribeToFamilyChanges } from "@taskbot/supabase-adapter";

/** Recarrega a tela quando chega um alerta ou muda uma tarefa da família. No modo demonstração não há tempo real. */
export function AtualizarEmTempoReal({ familyId }: { familyId: string }) {
  const router = useRouter();
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) return;
    const cliente = createBrowserClient(url, key);
    // Uma rajada de mudanças (aprovação em lote) vira um recarregamento só
    let espera: ReturnType<typeof setTimeout> | undefined;
    const recarregar = () => {
      clearTimeout(espera);
      espera = setTimeout(() => router.refresh(), 300);
    };
    const parar = subscribeToFamilyChanges(cliente, familyId, ["alerts", "task_completions"], recarregar, (erro) => console.error(erro));
    return () => {
      clearTimeout(espera);
      parar();
    };
  }, [familyId, router]);
  return null;
}
