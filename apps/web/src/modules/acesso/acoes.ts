"use server";

import { redirect } from "next/navigation";
import { acceptInvite, createChild, DomainError, inviteGuardian, setChildPin } from "@taskbot/domain";
import * as conta from "@/infra/conta";
import { getSessao, type Sessao } from "@/infra/container";
import { codigoValido, enderecoDoConvite, ehMotivo, type EstadoDoConvite, type MotivoDoConvite } from "./convite";
import { destinoSeguro } from "./destino";
import { lerEntrada, lerFamilia, lerNovaConta, TEXTO_DO_CONSENTIMENTO, type EstadoDaFamilia, type EstadoDoFormulario, type FamiliaNova } from "./formularios";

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
const CAMPOS_DA_RPC: Record<string, "familia" | "nome"> = { family_name: "familia", guardian_name: "nome" };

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
  const convite = form.get("convite");
  const codigo = typeof convite === "string" && codigoValido(convite) ? convite : null;
  if (!r.sessao) {
    // Projeto com confirmação de e-mail: o próximo passo fica para o primeiro login
    const depois = codigo ? "volte ao link do convite" : "entre para criar a família";
    return { aviso: `Conta criada. Abra o link que enviamos para o seu e-mail e depois ${depois}.` };
  }
  if (!codigo) redirect("/criar-familia");
  const recusa = await aceitar(await getSessao(), codigo, nome);
  redirect(recusa ? enderecoDoConvite(codigo, recusa) : "/painel?aviso=convite_aceito");
}

async function aceitar({ conta, deps }: Sessao, code: string, name: string): Promise<MotivoDoConvite | null> {
  if (!conta) return "indisponivel";
  try {
    await acceptInvite(deps, { guardianId: conta.id, email: conta.email, name, code });
    return null;
  } catch (e) {
    if (e instanceof DomainError) {
      const motivo = e.code === "nao_encontrado" ? e.code : e.details?.motivo;
      if (ehMotivo(motivo)) return motivo;
    }
    console.error(e);
    return "indisponivel";
  }
}

export async function aceitarConvite(_: EstadoDoConvite, form: FormData): Promise<EstadoDoConvite> {
  const codigo = String(form.get("convite") ?? "");
  const sessao = await getSessao();
  if (!sessao.conta) redirect(`/entrar?voltar=${encodeURIComponent(enderecoDoConvite(codigo))}`);
  const nome = String(form.get("nome") ?? "").trim() || sessao.conta.nome;
  if (!nome || nome.length > 60) return { erroNoNome: "Informe seu nome, com até 60 caracteres." };
  const recusa = await aceitar(sessao, codigo, nome);
  if (recusa) return { motivo: recusa };
  redirect("/painel?aviso=convite_aceito");
}

/** A família já existe: o que falhar daqui para frente fica para a tela Família, sem perder o resto. */
async function completarFamilia({ deps }: Sessao, guardianId: string, { criancas, convite }: FamiliaNova): Promise<boolean> {
  let completa = true;
  for (const { campos, pin } of criancas) {
    try {
      const crianca = await createChild(deps, { guardianId, ...campos });
      await setChildPin(deps, { guardianId, childId: crianca.id, pin });
    } catch (e) {
      console.error(e);
      completa = false;
    }
  }
  if (convite) {
    try {
      await inviteGuardian(deps, { guardianId, email: convite });
    } catch (e) {
      console.error(e);
      completa = false;
    }
  }
  return completa;
}

export async function criarFamilia(_: EstadoDaFamilia, form: FormData): Promise<EstadoDaFamilia> {
  const sessao = await getSessao();
  if (!sessao.conta) redirect("/entrar?voltar=/criar-familia");
  if (sessao.responsavel && !sessao.demo) redirect("/painel");
  const lido = lerFamilia(form, sessao.conta);
  if (!lido.ok) return lido.estado;
  const r = await conta.criarFamilia(lido.dados.familia, lido.dados.nome);
  if (!r.ok) {
    if (r.falha === "ja_tem_familia") redirect("/painel");
    if (r.falha === "sem_sessao") redirect("/entrar?voltar=/criar-familia");
    const erros = Object.fromEntries((r.campos ?? []).flatMap((c) => (CAMPOS_DA_RPC[c] ? [[CAMPOS_DA_RPC[c], "Confira este campo."]] : [])));
    return { erro: MENSAGENS[r.falha], erros };
  }
  const completa = await completarFamilia(sessao, sessao.conta.id, lido.dados);
  redirect(`/criar-familia?pronto=${completa ? "1" : "parcial"}`);
}

/** Família Souza pronta, para conhecer o app sem cadastrar nada. */
export async function carregarExemplo(): Promise<{ erro?: string }> {
  const sessao = await getSessao();
  if (!sessao.conta) redirect("/entrar?voltar=/criar-familia");
  // Só para a conta nova: em uma família que já existe, o exemplo se restaura em Família
  if (sessao.responsavel) redirect("/painel");
  const r = await conta.carregarExemplo(sessao.conta.nome || "Responsável");
  if (!r.ok) return { erro: MENSAGENS[r.falha] };
  redirect("/criar-familia?pronto=exemplo");
}

export async function sair(form: FormData) {
  await conta.sair();
  const voltar = form.get("voltar");
  redirect(typeof voltar === "string" ? `/entrar?voltar=${encodeURIComponent(destinoSeguro(voltar))}` : "/entrar");
}
