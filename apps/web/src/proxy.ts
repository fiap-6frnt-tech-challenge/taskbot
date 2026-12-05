import { NextResponse, type NextRequest } from "next/server";
import { clienteDoProxy } from "@/infra/supabase";

/** Rotas da área dos pais: sem sessão de responsável, vão para /entrar. */
const AREA_DOS_PAIS = ["/painel", "/fila"];

/**
 * SPIKE B — proxy.ts (o antigo middleware.ts no Next 16): renova a sessão em toda requisição
 * e protege a área dos pais. Sem variáveis do Supabase (modo demonstração), só segue.
 */
export async function proxy(request: NextRequest) {
  const proxy = clienteDoProxy(request, () => NextResponse.next({ request }));
  if (!proxy) return NextResponse.next();

  // Não colocar nada entre a criação do cliente e getClaims: é aqui que o token é renovado
  const { data } = await proxy.cliente.auth.getClaims();
  const claims = data?.claims;

  const protegida = AREA_DOS_PAIS.some((p) => request.nextUrl.pathname.startsWith(p));
  if (protegida && (!claims || claims.is_anonymous)) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.searchParams.set("voltar", request.nextUrl.pathname);
    const redirecionar = NextResponse.redirect(destino);
    // Leva junto os cookies renovados (ou apagados) pelo getClaims
    for (const cookie of proxy.saida().cookies.getAll()) redirecionar.cookies.set(cookie);
    return redirecionar;
  }
  return proxy.saida();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
