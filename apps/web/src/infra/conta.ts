import "server-only";
import type { AuthError, PostgrestError } from "@supabase/supabase-js";
import { clienteDaRequisicao } from "./supabase";

/**
 * Operações de conta do responsável. A autenticação não é porta do domínio: fica na infra,
 * junto do cliente. No modo demonstração, toda operação dá certo e não muda nada.
 */

/** Por que a operação não deu certo. A tela escolhe a mensagem. */
export type FalhaDaConta =
  /** E-mail ou senha não conferem. Uma resposta só, que não revela se o e-mail existe. */
  | "credenciais"
  /** A senha confere, mas o e-mail ainda não foi confirmado (projeto com confirmação ligada). */
  | "email_nao_confirmado"
  /** Cadastro recusado. Inclui o e-mail já usado, sem dizer que é esse o motivo. */
  | "cadastro_recusado"
  | "senha_fraca"
  | "email_invalido"
  | "muitas_tentativas"
  /** Sem conta de responsável na sessão (saiu, venceu ou é a sessão da criança). */
  | "sem_sessao"
  /** A conta já tem família. */
  | "ja_tem_familia"
  /** O banco recusou campos (`dados_invalidos` do ADR-004). */
  | "dados_invalidos"
  | "indisponivel";

export type Resultado<T = object> = ({ ok: true } & T) | { ok: false; falha: FalhaDaConta; campos?: string[] };

function falhaDoAuth(erro: AuthError, padrao: FalhaDaConta): FalhaDaConta {
  switch (erro.code) {
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "muitas_tentativas";
    case "weak_password":
      return "senha_fraca";
    case "email_address_invalid":
      return "email_invalido";
    default:
      // Falha de rede (status 0 ou ausente) ou Auth fora do ar
      return !erro.status || erro.status >= 500 ? "indisponivel" : padrao;
  }
}

export async function entrarComSenha(email: string, senha: string): Promise<Resultado> {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return { ok: true };
  const { error } = await cliente.auth.signInWithPassword({ email, password: senha });
  if (!error) return { ok: true };
  // O Auth só responde email_not_confirmed depois de conferir a senha: não revela se o e-mail existe
  if (error.code === "email_not_confirmed") return { ok: false, falha: "email_nao_confirmado" };
  return { ok: false, falha: falhaDoAuth(error, "credenciais") };
}

export interface NovaConta {
  nome: string;
  email: string;
  senha: string;
  /** O texto que a pessoa marcou e quando. Vai para os metadados da conta, no Auth. */
  consentimento: { texto: string; aceitoEm: Date };
}

/**
 * Cria a conta. A família vem depois, em `criarFamilia`, com o nome guardado aqui.
 * `sessao: false` quando o projeto pede confirmação de e-mail: a conta existe, mas só entra depois
 * de confirmar. Nesse caso o Auth também responde assim para um e-mail que já existe, sem revelar.
 */
export async function criarConta(nova: NovaConta): Promise<Resultado<{ sessao: boolean }>> {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return { ok: true, sessao: true };
  const { data, error } = await cliente.auth.signUp({
    email: nova.email,
    password: nova.senha,
    options: {
      data: {
        nome: nova.nome,
        consentimento: { texto: nova.consentimento.texto, aceito_em: nova.consentimento.aceitoEm.toISOString() },
      },
    },
  });
  if (error) return { ok: false, falha: falhaDoAuth(error, "cadastro_recusado") };
  return { ok: true, sessao: data.session !== null };
}

/** Os erros das RPCs chegam como `P0001`, com o código na mensagem e o detalhe em JSON (ADR-004). */
function falhaDaRpc(erro: PostgrestError): Resultado {
  if (erro.code !== "P0001") return { ok: false, falha: "indisponivel" };
  let detalhe: { campos?: unknown; motivo?: unknown } = {};
  try {
    detalhe = JSON.parse(erro.details ?? "{}");
  } catch {
    // Sem detalhe: fica só o código
  }
  switch (erro.message) {
    case "sem_sessao":
    case "so_responsavel":
      return { ok: false, falha: "sem_sessao" };
    case "acao_nao_permitida":
      return detalhe.motivo === "ja_tem_familia" ? { ok: false, falha: "ja_tem_familia" } : { ok: false, falha: "indisponivel" };
    case "dados_invalidos":
      return {
        ok: false,
        falha: "dados_invalidos",
        campos: Array.isArray(detalhe.campos) ? detalhe.campos.filter((c): c is string => typeof c === "string") : [],
      };
    default:
      return { ok: false, falha: "indisponivel" };
  }
}

/** Cria a família e o primeiro responsável (`create_family`). A conta vira responsável da família. */
export async function criarFamilia(nomeDaFamilia: string, nomeDoResponsavel: string): Promise<Resultado> {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return { ok: true };
  const { error } = await cliente.rpc("create_family", { family_name: nomeDaFamilia, guardian_name: nomeDoResponsavel });
  return error ? falhaDaRpc(error) : { ok: true };
}

/**
 * Cria a família de exemplo ou devolve Lia e Theo ao começo (`load_example_family`). A conta sem família
 * ganha a Família Souza. No modo demonstração, a família de exemplo já é a do servidor.
 */
export async function carregarExemplo(nomeDoResponsavel?: string): Promise<Resultado> {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return { ok: true };
  const { error } = await cliente.rpc("load_example_family", nomeDoResponsavel ? { guardian_name: nomeDoResponsavel } : {});
  if (error) console.error(error);
  return error ? falhaDaRpc(error) : { ok: true };
}

/** Os perfis de exemplo que ainda estão na família. null se o exemplo nunca foi carregado. */
export async function criancasDeExemplo(): Promise<string[] | null> {
  const cliente = await clienteDaRequisicao();
  if (!cliente) return null;
  const { data, error } = await cliente.rpc("example_children");
  if (error) console.error(error);
  return error ? null : data;
}

/** Sai só deste navegador. O padrão do supabase-js ("global") encerraria também a sessão do app. */
export async function sair() {
  const cliente = await clienteDaRequisicao();
  await cliente?.auth.signOut({ scope: "local" });
}
