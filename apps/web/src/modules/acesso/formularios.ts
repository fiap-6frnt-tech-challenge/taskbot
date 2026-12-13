import { toIsoDate, type ChildFields } from "@taskbot/domain";
import { errosDaCrianca, lerCrianca, type ErrosDaCrianca } from "@/shared/crianca/formulario";
import { erroDoEmail } from "@/shared/email";

/**
 * Regras e textos dos formulários de acesso. Sem Next nem Supabase: a tela usa os textos e a
 * Server Action valida com as mesmas regras.
 */

/** Igual a `minimum_password_length` do supabase/config.toml. */
export const SENHA_MINIMA = 8;
/** O bcrypt do Auth só considera os primeiros 72 bytes. */
const SENHA_MAXIMA = 72;
/** Igual ao limite de `create_family` (nome da família e do responsável). */
const NOME_MAXIMO = 60;

/** O que o responsável marca no cadastro. Vai, com a data, para os metadados da conta. */
export const TEXTO_DO_CONSENTIMENTO = "Sou responsável legal pelas crianças que vou cadastrar e aceito a política de privacidade.";

export type CampoDeAcesso = "nome" | "email" | "senha" | "consentimento" | "familia";

/** Fuso com que a família nasce no banco. */
const FUSO_INICIAL = "America/Sao_Paulo";

export interface EstadoDoFormulario {
  /** Mensagem geral, anunciada pelo leitor de tela. */
  erro?: string;
  /** Uma mensagem por campo, mostrada embaixo dele. */
  erros?: Partial<Record<CampoDeAcesso, string>>;
  /** O que a pessoa digitou, menos a senha, para o formulário não voltar vazio. */
  valores?: Partial<Record<CampoDeAcesso, string>>;
  /** Deu certo, mas falta um passo (confirmar o e-mail). */
  aviso?: string;
}

type Leitura<T> = { ok: true; dados: T } | { ok: false; estado: EstadoDoFormulario };

function texto(form: FormData, campo: CampoDeAcesso) {
  const valor = form.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
}

/** A senha não passa por trim: espaço no começo ou no fim também conta. */
function senhaDe(form: FormData) {
  const valor = form.get("senha");
  return typeof valor === "string" ? valor : "";
}

function erroDoNome(nome: string, vazio: string) {
  if (!nome) return vazio;
  return nome.length > NOME_MAXIMO ? `Use até ${NOME_MAXIMO} caracteres.` : undefined;
}

/** Mensagem do Figma: "Use 8 caracteres ou mais. Falta 1." */
function erroDaSenhaNova(senha: string) {
  if (senha.length > SENHA_MAXIMA) return `Use até ${SENHA_MAXIMA} caracteres.`;
  const faltam = SENHA_MINIMA - senha.length;
  if (faltam <= 0) return undefined;
  return `Use ${SENHA_MINIMA} caracteres ou mais. ${faltam === 1 ? "Falta 1" : `Faltam ${faltam}`}.`;
}

function resultado<T>(
  dados: T,
  erros: Partial<Record<CampoDeAcesso, string | undefined>>,
  valores: EstadoDoFormulario["valores"],
): Leitura<T> {
  const comErro: EstadoDoFormulario["erros"] = Object.fromEntries(Object.entries(erros).filter(([, mensagem]) => mensagem));
  return Object.keys(comErro).length === 0 ? { ok: true, dados } : { ok: false, estado: { erros: comErro, valores } };
}

export function lerEntrada(form: FormData) {
  const email = texto(form, "email");
  const senha = senhaDe(form);
  return resultado({ email, senha }, { email: erroDoEmail(email), senha: senha ? undefined : "Informe a senha." }, { email });
}

export function lerNovaConta(form: FormData) {
  const nome = texto(form, "nome");
  const email = texto(form, "email");
  const senha = senhaDe(form);
  const consentimento = texto(form, "consentimento") === "sim";
  return resultado(
    { nome, email, senha },
    {
      nome: erroDoNome(nome, "Informe seu nome."),
      email: erroDoEmail(email),
      senha: erroDaSenhaNova(senha),
      consentimento: consentimento ? undefined : "Para criar a conta, confirme que você é responsável legal e aceita a política de privacidade.",
    },
    { nome, email, consentimento: consentimento ? "sim" : "" },
  );
}

export const hojeParaCadastro = () => toIsoDate(new Date(), FUSO_INICIAL);

export interface EstadoDaFamilia {
  erro?: string;
  erros?: Partial<Record<"nome" | "familia" | "convite", string>>;
  /** Pela chave da criança no formulário. */
  criancas?: Record<string, ErrosDaCrianca>;
}

export const prefixoDaCrianca = (chave: string) => `crianca-${chave}.`;

export interface FamiliaNova {
  familia: string;
  nome: string;
  criancas: { campos: ChildFields; pin: string }[];
  convite?: string;
}

/** Confere tudo antes de gravar a família. O nome do responsável só é pedido quando a conta não tem nome. */
export function lerFamilia(form: FormData, conta: { nome: string; email: string }): { ok: true; dados: FamiliaNova } | { ok: false; estado: EstadoDaFamilia } {
  const familia = texto(form, "familia");
  const nome = texto(form, "nome") || conta.nome;
  const convite = String(form.get("convite") ?? "").trim();
  const hoje = hojeParaCadastro();
  const chaves = form.getAll("crianca").map(String);
  const criancas = chaves.map((chave) => lerCrianca(form, prefixoDaCrianca(chave)));

  const errosDasCriancas = Object.fromEntries(
    chaves.map((chave, i) => [chave, errosDaCrianca(criancas[i]!.campos, hoje, { pin: criancas[i]!.pin })] as const).filter(([, erros]) => Object.keys(erros).length > 0),
  );
  const erros = Object.fromEntries(
    Object.entries({
      nome: erroDoNome(nome, "Informe seu nome."),
      familia: erroDoNome(familia, "Informe o nome da família."),
      convite: convite && (convite.toLowerCase() === conta.email.toLowerCase() ? "Esse é o seu e-mail. Use o de quem você quer convidar." : erroDoEmail(convite)),
    }).filter(([, mensagem]) => mensagem),
  );
  if (Object.keys(erros).length || Object.keys(errosDasCriancas).length) return { ok: false, estado: { erros, criancas: errosDasCriancas } };
  return { ok: true, dados: { familia, nome, criancas, ...(convite ? { convite } : {}) } };
}
