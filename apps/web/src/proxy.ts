import { NextResponse, type NextRequest } from "next/server";
import { clienteDoProxy } from "@/infra/supabase";

/**
 * Rotas que pedem a conta de um responsável. Toda rota nova da área dos pais entra aqui.
 * O proxy não é a única defesa: a página confere de novo com `exigirResponsavel()`.
 */
const ROTAS_DO_RESPONSAVEL = ["/painel", "/fila", "/tarefas", "/agenda", "/familia", "/criar-familia", "/trocas", "/recompensas", "/preferencias", "/alertas"];

function protegida(caminho: string) {
  return ROTAS_DO_RESPONSAVEL.some((rota) => caminho === rota || caminho.startsWith(`${rota}/`));
}

/**
 * proxy.ts (o antigo middleware.ts no Next 16): renova a sessão em toda requisição e manda para
 * /entrar quem abre a área dos pais sem conta de responsável. No modo demonstração, só segue.
 */
export async function proxy(request: NextRequest) {
  const proxy = clienteDoProxy(request, () => NextResponse.next({ request }));
  if (!proxy) return NextResponse.next();

  // Nada entre a criação do cliente e o getClaims: é aqui que o token vencido é renovado.
  // getClaims confere a assinatura do JWT; getSession só lê o cookie e não decide acesso.
  const { data } = await proxy.cliente.auth.getClaims();
  const claims = data?.claims;

  // A sessão anônima é a da criança (ADR-003): não entra na área dos pais
  if (protegida(request.nextUrl.pathname) && (!claims || claims.is_anonymous)) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/entrar";
    destino.search = "";
    destino.searchParams.set("voltar", request.nextUrl.pathname);
    const redirecionar = NextResponse.redirect(destino);
    // Leva junto os cookies renovados (ou apagados) pelo getClaims; sem isso, o token novo se perde
    for (const cookie of proxy.saida().cookies.getAll()) redirecionar.cookies.set(cookie);
    return redirecionar;
  }
  return proxy.saida();
}

export const config = {
  // Toda rota que lê a sessão passa pelo proxy, para o Server Component nunca ser quem renova
  // o token (Spike B: o refresh token gasto duas vezes derruba a sessão). Só os estáticos ficam de fora.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
