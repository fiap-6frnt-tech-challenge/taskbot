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
/** A mesma conferência do `create_invite`. */
const FORMATO_DE_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** O que o responsável marca no cadastro. Vai, com a data, para os metadados da conta. */
export const TEXTO_DO_CONSENTIMENTO = "Sou responsável legal pelas crianças que vou cadastrar e aceito a política de privacidade.";

export type CampoDeAcesso = "nome" | "email" | "senha" | "consentimento" | "familia";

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

function erroDoEmail(email: string) {
  if (!email) return "Informe o e-mail.";
  return FORMATO_DE_EMAIL.test(email) ? undefined : "Confira o e-mail: falta o @ ou o domínio.";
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

/** O nome do responsável vem do cadastro. O campo só aparece quando a conta não tem nome. */
export function lerFamilia(form: FormData, nomeDaConta: string) {
  const familia = texto(form, "familia");
  const nome = texto(form, "nome") || nomeDaConta;
  return resultado(
    { familia, nome },
    { familia: erroDoNome(familia, "Informe o nome da família."), nome: erroDoNome(nome, "Informe seu nome.") },
    { familia, nome },
  );
}
