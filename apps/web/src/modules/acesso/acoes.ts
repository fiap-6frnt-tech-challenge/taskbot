"use server";

import { redirect } from "next/navigation";
import * as conta from "@/infra/conta";
import { getSessao } from "@/infra/container";
import { destinoSeguro } from "./destino";
import { lerEntrada, lerFamilia, lerNovaConta, TEXTO_DO_CONSENTIMENTO, type CampoDeAcesso, type EstadoDoFormulario } from "./formularios";

/** Cada falha vira uma mensagem: a Server Action nunca deixa o erro chegar como 500. */
const MENSAGENS: Record<conta.FalhaDaConta, string> = {
  credenciais: "E-mail ou senha não conferem.",
  email_nao_confirmado: "Falta confirmar o e-mail. Abra o link que enviamos e entre de novo.",
  cadastro_recusado: "Não foi possível criar a conta com esses dados. Se você já tem conta, entre com seu e-mail e senha.",
  senha_fraca: "Essa senha é fácil de adivinhar. Escolha outra.",
  email_invalido: "Confira o e-mail.",
  muitas_tentativas: "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.",
  sem_sessao: "Sua sessão terminou. Entre de novo para continuar.",
  ja_tem_familia: "Sua conta já tem uma família.",
  dados_invalidos: "Confira os campos destacados.",
  indisponivel: "Não conseguimos falar com o servidor agora. Tente de novo daqui a pouco.",
};

/** Campos que o `create_family` recusa (`dados_invalidos`) → campos do formulário. */
const CAMPOS_DA_RPC: Record<string, CampoDeAcesso> = { family_name: "familia", guardian_name: "nome" };

export async function entrar(_: EstadoDoFormulario, form: FormData): Promise<EstadoDoFormulario> {
  const lido = lerEntrada(form);
  if (!lido.ok) return lido.estado;
  const r = await conta.entrarComSenha(lido.dados.email, lido.dados.senha);
  if (!r.ok) return { erro: MENSAGENS[r.falha], valores: { email: lido.dados.email } };
  // Conta sem família: a área dos pais manda para /criar-familia
  redirect(destinoSeguro(form.get("voltar")));
}

export async function criarConta(_: EstadoDoFormulario, form: FormData): Promise<EstadoDoFormulario> {
  const lido = lerNovaConta(form);
  if (!lido.ok) return lido.estado;
  const { nome, email, senha } = lido.dados;
  const valores = { nome, email, consentimento: "sim" };
  const r = await conta.criarConta({ nome, email, senha, consentimento: { texto: TEXTO_DO_CONSENTIMENTO, aceitoEm: new Date() } });
  if (!r.ok) {
    const mensagem = MENSAGENS[r.falha];
    if (r.falha === "senha_fraca") return { erros: { senha: mensagem }, valores };
    if (r.falha === "email_invalido") return { erros: { email: mensagem }, valores };
    return { erro: mensagem, valores };
  }
  // Projeto com confirmação de e-mail: a família é criada no primeiro login, pelo mesmo /criar-familia
  if (!r.sessao) return { aviso: "Conta criada. Abra o link que enviamos para o seu e-mail e depois entre para criar a família." };
  redirect("/criar-familia");
}

export async function criarFamilia(_: EstadoDoFormulario, form: FormData): Promise<EstadoDoFormulario> {
  const sessao = await getSessao();
  if (!sessao.conta) redirect("/entrar?voltar=/criar-familia");
  if (sessao.responsavel && !sessao.demo) redirect("/painel");
  const lido = lerFamilia(form, sessao.conta.nome);
  if (!lido.ok) return lido.estado;
  const r = await conta.criarFamilia(lido.dados.familia, lido.dados.nome);
  if (!r.ok) {
    if (r.falha === "ja_tem_familia") redirect("/painel");
    if (r.falha === "sem_sessao") redirect("/entrar?voltar=/criar-familia");
    const erros = Object.fromEntries((r.campos ?? []).flatMap((c) => (CAMPOS_DA_RPC[c] ? [[CAMPOS_DA_RPC[c], "Confira este campo."]] : [])));
    return { erro: MENSAGENS[r.falha], erros, valores: lido.dados };
  }
  redirect("/painel");
}

export async function sair() {
  await conta.sair();
  redirect("/entrar");
}
