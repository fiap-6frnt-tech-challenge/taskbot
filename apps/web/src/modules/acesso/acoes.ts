"use server";

import { redirect } from "next/navigation";
import { cadastrarFamilia, entrarComSenha, sair } from "@/infra/container";

export interface EstadoDoFormulario {
  erro?: string;
}

function destinoSeguro(valor: FormDataEntryValue | null) {
  // Só caminhos internos: evita redirecionamento aberto pelo ?voltar=.
  // Recusa "//" e também "/\": o navegador lê "/\exemplo.com" como "//exemplo.com".
  const destino = typeof valor === "string" ? valor : "";
  return /^\/(?![/\\])/.test(destino) ? destino : "/painel";
}

export async function entrar(_: EstadoDoFormulario, form: FormData): Promise<EstadoDoFormulario> {
  const r = await entrarComSenha(String(form.get("email") ?? ""), String(form.get("senha") ?? ""));
  // Mensagem única: não revela se o e-mail existe
  if (!r.ok) return { erro: "E-mail ou senha não conferem." };
  redirect(destinoSeguro(form.get("voltar")));
}

export async function cadastrar(_: EstadoDoFormulario, form: FormData): Promise<EstadoDoFormulario> {
  const r = await cadastrarFamilia(
    String(form.get("email") ?? ""),
    String(form.get("senha") ?? ""),
    String(form.get("nome") ?? ""),
    String(form.get("familia") ?? ""),
  );
  if (!r.ok) return { erro: "Não foi possível criar a conta. Confira os dados e tente de novo." };
  redirect("/painel");
}

export async function sairDaConta() {
  await sair();
  redirect("/entrar");
}
