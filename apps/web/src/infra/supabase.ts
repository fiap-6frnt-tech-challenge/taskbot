import "server-only";
import { cache } from "react";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";

/**
 * Clientes Supabase da web, com a sessão em cookies (@supabase/ssr). Ver o Spike B
 * (docs/adr/spikes/b-sessao-no-next.md).
 *
 * As variáveis NEXT_PUBLIC_* entram no build: sem elas, a web fica em modo demonstração.
 */
export function configDoSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? { url, key } : null;
}

/**
 * Server Components, Server Actions e Route Handlers. O `cache` do React faz um cliente por
 * requisição: a página e a ação da mesma requisição dividem o cliente; requisições diferentes, nunca.
 * Devolve null no modo demonstração.
 */
export const clienteDaRequisicao = cache(async () => {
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
          // Server Component não grava cookie. Quem renova a sessão é o proxy.ts, que passa antes
        }
      },
    },
  });
});

/** proxy.ts: lê os cookies da requisição e devolve os renovados na resposta. */
export function clienteDoProxy(request: NextRequest, resposta: () => NextResponse) {
  const config = configDoSupabase();
  if (!config) return null;
  let saida = resposta();
  const cliente = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        // O cookie novo vai também para a requisição, para os Server Components desta mesma
        // requisição já lerem o token renovado
        for (const { name, value } of lista) request.cookies.set(name, value);
        saida = resposta();
        for (const { name, value, options } of lista) saida.cookies.set(name, value, options);
      },
    },
  });
  return { cliente, saida: () => saida };
}
