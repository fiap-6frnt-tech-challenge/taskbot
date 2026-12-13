/** A mesma conferência do `create_invite`. */
const FORMATO_DE_EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function erroDoEmail(email: string) {
  if (!email) return "Informe o e-mail.";
  if (FORMATO_DE_EMAIL.test(email)) return undefined;
  return /^[^@\s]+@[^@\s]+$/.test(email) ? "Confira o e-mail: falta o domínio (ex.: .com)." : "Confira o e-mail: ele é como nome@exemplo.com.";
}
