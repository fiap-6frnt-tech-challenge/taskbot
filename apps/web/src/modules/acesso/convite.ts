const CODIGO = /^[A-Z0-9]{8}$/i;

export const codigoValido = (codigo: string) => CODIGO.test(codigo);

/** Por que o convite não entrou (os motivos do `accept_invite`), para a tela dizer o próximo passo. */
export type MotivoDoConvite = "vencido" | "usado" | "revogado" | "outro_email" | "nao_encontrado" | "ja_tem_familia" | "indisponivel";

export interface EstadoDoConvite {
  motivo?: MotivoDoConvite;
  erroNoNome?: string;
}

export const MENSAGENS_DO_CONVITE: Record<MotivoDoConvite, { titulo: string; texto: string }> = {
  vencido: { titulo: "Este convite venceu", texto: "O link vale 48 horas. Peça um convite novo para quem convidou você." },
  usado: { titulo: "Este convite já foi usado", texto: "Cada link serve para uma conta só. Se foi você que aceitou, já pode acompanhar a família." },
  revogado: { titulo: "Este convite foi cancelado", texto: "Quem convidou cancelou este link. Se precisar, peça um convite novo." },
  outro_email: { titulo: "Este convite é para outro e-mail", texto: "Entre com o e-mail que recebeu o convite, ou peça um convite novo para este." },
  nao_encontrado: { titulo: "Não encontramos este convite", texto: "Confira se o link veio inteiro: o código tem 8 letras e números." },
  ja_tem_familia: { titulo: "Sua conta já tem uma família", texto: "Cada conta participa de uma família só. Para entrar em outra, use uma conta com outro e-mail." },
  indisponivel: { titulo: "Não conseguimos abrir o convite", texto: "O servidor não respondeu. O convite continua valendo: tente de novo daqui a pouco." },
};

export const ehMotivo = (valor: unknown): valor is MotivoDoConvite => typeof valor === "string" && Object.hasOwn(MENSAGENS_DO_CONVITE, valor);

export const enderecoDoConvite = (codigo: string, motivo?: MotivoDoConvite) => `/convite/${encodeURIComponent(codigo)}${motivo ? `?motivo=${motivo}` : ""}`;

export function codigoNoEndereco(voltar: unknown): string | null {
  const codigo = typeof voltar === "string" ? /^\/convite\/([^/?#]+)/.exec(voltar)?.[1] : undefined;
  return codigo && codigoValido(codigo) ? codigo : null;
}
