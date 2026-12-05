import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

/**
 * SPIKE B — clientes Supabase da web com sessão em cookies (@supabase/ssr).
 * Sem variáveis, devolve null e o app fica no modo demonstração.
 */
export function configDoSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

/** Server Components, Server Actions e Route Handlers: um cliente por requisição. */
export async function clienteDaRequisicao() {
  const config = configDoSupabase();
  if (!config) return null;
  const loja = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (lista) => {
        try {
          for (const { name, value, options } of lista) loja.set(name, value, options);
        } catch {
          // Server Component não grava cookie; quem renova a sessão é o proxy.ts
        }
      },
    },
  });
}

/** proxy.ts: lê os cookies da requisição e devolve os renovados na resposta. */
export function clienteDoProxy(request: NextRequest, resposta: () => NextResponse) {
  const config = configDoSupabase();
  if (!config) return null;
  let saida = resposta();
  const cliente = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        saida = resposta();
        for (const { name, value, options } of lista) saida.cookies.set(name, value, options);
      },
    },
  });
  return { cliente, saida: () => saida };
}
