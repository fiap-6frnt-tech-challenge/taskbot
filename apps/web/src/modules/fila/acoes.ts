"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { approveCompletion, type Autonomy } from "@taskbot/domain";
import { getSessao } from "@/infra/container";

/** SPIKE B — Server Action que grava: caso de uso do domínio com o container da requisição. */
export async function aprovar(form: FormData) {
  const { deps, responsavel } = await getSessao();
  if (!responsavel) redirect("/entrar");
  await approveCompletion(deps, {
    guardianId: responsavel.id,
    completionId: String(form.get("conclusao")),
    autonomy: String(form.get("autonomia") ?? "sozinho") as Autonomy,
  });
  revalidatePath("/fila");
}
