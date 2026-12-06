/** Origem fictícia: só serve para comparar a origem do destino. */
const ORIGEM = "http://taskbot.invalid";

/** Telas de acesso: voltar para elas depois de entrar não faz sentido. */
const TELAS_DE_ACESSO = ["/entrar", "/criar-conta"];

/**
 * Para onde ir depois de entrar (`?voltar=`). Só caminhos desta origem, para o link não virar um
 * redirecionamento aberto.
 *
 * O teste é feito com o mesmo leitor de URL do navegador, e não com uma expressão regular:
 * - "/\exemplo.com" vira "//exemplo.com";
 * - "/<tab>/exemplo.com" também, porque o navegador apaga tab e quebra de linha da URL.
 */
export function destinoSeguro(valor: unknown, padrao = "/painel"): string {
  if (typeof valor !== "string" || !valor.startsWith("/")) return padrao;
  let url: URL;
  try {
    url = new URL(valor, ORIGEM);
  } catch {
    return padrao;
  }
  if (url.origin !== ORIGEM || TELAS_DE_ACESSO.includes(url.pathname)) return padrao;
  return `${url.pathname}${url.search}${url.hash}`;
}
